package com.mangalorehomes.propertyweb.auth;

import com.mangalorehomes.propertyweb.auth.dto.AuthLoginRequest;
import com.mangalorehomes.propertyweb.auth.dto.AuthResponse;
import com.mangalorehomes.propertyweb.auth.dto.AuthSignupRequest;
import com.mangalorehomes.propertyweb.auth.dto.ForgotPasswordRequest;
import com.mangalorehomes.propertyweb.auth.dto.MeResponse;
import com.mangalorehomes.propertyweb.auth.dto.OtpRequest;
import com.mangalorehomes.propertyweb.auth.dto.OtpVerifyRequest;
import com.mangalorehomes.propertyweb.auth.dto.ResetPasswordRequest;
import com.mangalorehomes.propertyweb.security.SecurityUser;
import com.mangalorehomes.propertyweb.users.UserRepository;
import com.mangalorehomes.propertyweb.api.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  private final AuthService auth;
  private final UserRepository users;
  private final PasswordResetService passwordReset;
  private final RateLimiter limiter;
  private final OtpService otp;

  private static final long MIN15 = 15 * 60 * 1000L;
  private static final long HOUR = 60 * 60 * 1000L;
  private static final int MAX_FAILED_LOGINS = 8;

  public AuthController(
      AuthService auth,
      UserRepository users,
      PasswordResetService passwordReset,
      RateLimiter limiter,
      OtpService otp) {
    this.otp = otp;
    this.auth = auth;
    this.users = users;
    this.passwordReset = passwordReset;
    this.limiter = limiter;
  }

  @PostMapping("/signup")
  public AuthResponse signup(@Valid @RequestBody AuthSignupRequest req, HttpServletRequest http) {
    limiter.hit("signup:" + RateLimiter.clientIp(http), 10, HOUR, "Too many sign-ups. Please try again later.");
    return auth.signup(req);
  }

  @PostMapping("/login")
  public AuthResponse login(@Valid @RequestBody AuthLoginRequest req, HttpServletRequest http) {
    // Failed attempts are counted per account (stops password guessing on one user) and per IP
    // (stops one client spraying many accounts). A successful login clears the account counter.
    String accountKey = "login-fail:" + req.identifier().trim().toLowerCase(Locale.ROOT);
    String ipKey = "login-fail-ip:" + RateLimiter.clientIp(http);
    String msg = "Too many failed sign-in attempts. Please wait 15 minutes or reset your password.";
    limiter.check(accountKey, MAX_FAILED_LOGINS, MIN15, msg);
    limiter.check(ipKey, 30, MIN15, msg);
    try {
      var res = auth.login(req);
      limiter.reset(accountKey);
      return res;
    } catch (RuntimeException e) {
      limiter.hit(accountKey, Integer.MAX_VALUE, MIN15, msg);
      limiter.hit(ipKey, Integer.MAX_VALUE, MIN15, msg);
      throw e;
    }
  }

  @GetMapping("/me")
  public MeResponse me(@AuthenticationPrincipal SecurityUser principal) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated");
    }
    var u = users.findById(principal.id()).orElseThrow();
    return new MeResponse(
        u.id,
        u.fullName,
        u.email,
        u.phone,
        u.businessName,
        u.role.name(),
        u.status.name());
  }

  @PostMapping("/forgot-password")
  public Map<String, Object> forgotPassword(
      @Valid @RequestBody ForgotPasswordRequest req, HttpServletRequest http) {
    limiter.hit("forgot:" + RateLimiter.clientIp(http), 5, MIN15, "Too many reset requests. Please wait 15 minutes.");
    passwordReset.requestReset(req.identifier());
    return Map.of("ok", true);
  }

  @PostMapping("/reset-password")
  public Map<String, Object> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
    passwordReset.resetWithToken(req.token(), req.newPassword());
    return Map.of("ok", true);
  }

  /** Sends a 6-digit sign-in code on WhatsApp. Limits: 1/minute and 5/hour per phone, 20/hour per IP. */
  @PostMapping("/otp/request")
  public Map<String, Object> otpRequest(@Valid @RequestBody OtpRequest req, HttpServletRequest http) {
    return otp.request(req.phone(), RateLimiter.clientIp(http));
  }

  /**
   * Signs in with the code. Unknown phone: without fullName answers 404 {needsName:true} (the
   * code stays usable); with fullName a buyer account is created.
   */
  @PostMapping("/otp/verify")
  public ResponseEntity<?> otpVerify(@Valid @RequestBody OtpVerifyRequest req, HttpServletRequest http) {
    limiter.hit("otp-verify-ip:" + RateLimiter.clientIp(http), 60, MIN15, "Too many attempts. Please wait 15 minutes.");
    try {
      return ResponseEntity.ok(otp.verify(req.phone(), req.code(), req.fullName()));
    } catch (OtpService.NeedsNameException e) {
      return ResponseEntity.status(HttpStatus.NOT_FOUND)
          .body(Map.of("needsName", true, "message", "No account uses this number yet. Tell us your name to create one."));
    }
  }
}
