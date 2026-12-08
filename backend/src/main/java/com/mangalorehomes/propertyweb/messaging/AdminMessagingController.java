package com.mangalorehomes.propertyweb.messaging;

import com.mangalorehomes.propertyweb.api.RateLimiter;
import com.mangalorehomes.propertyweb.auth.OtpService;
import com.mangalorehomes.propertyweb.notifications.MailNotificationService;
import com.mangalorehomes.propertyweb.security.SecurityUser;
import com.mangalorehomes.propertyweb.users.UserRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Admin: which messaging channels are set up, and a test email. */
@RestController
@PreAuthorize("hasRole('ADMIN')")
public class AdminMessagingController {
  private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

  private final MailNotificationService mail;
  private final WhatsAppSender whatsApp;
  private final PushService push;
  private final OtpService otp;
  private final FollowUpJob followUps;
  private final UserRepository users;
  private final RateLimiter limiter;

  public AdminMessagingController(
      MailNotificationService mail,
      WhatsAppSender whatsApp,
      PushService push,
      OtpService otp,
      FollowUpJob followUps,
      UserRepository users,
      RateLimiter limiter) {
    this.mail = mail;
    this.whatsApp = whatsApp;
    this.push = push;
    this.otp = otp;
    this.followUps = followUps;
    this.users = users;
    this.limiter = limiter;
  }

  public record TestMailRequest(String to) {}

  @GetMapping("/api/admin/messaging/status")
  public Map<String, Object> status() {
    var m = new LinkedHashMap<String, Object>();
    m.put("email", mail.status());
    var wa = new LinkedHashMap<String, Object>(whatsApp.status());
    wa.put("otpDevEcho", otp.devEchoEnabled());
    m.put("whatsapp", wa);
    m.put("push", push.status());
    m.put("followups", Map.of("enabled", followUps.isEnabled()));
    return m;
  }

  @PostMapping("/api/admin/mail/test")
  public Map<String, Object> testMail(
      @AuthenticationPrincipal SecurityUser me, @RequestBody(required = false) TestMailRequest req) {
    limiter.hit("mail-test:" + me.id(), 10, 10 * 60 * 1000L, "Too many test emails. Please wait a few minutes.");
    String to = req == null || req.to() == null ? "" : req.to().trim();
    if (to.isEmpty()) {
      to = users.findById(me.id()).map(u -> u.email == null ? "" : u.email).orElse("");
      if (to.isEmpty()) throw new IllegalArgumentException("Your account has no email. Type an address to send the test to.");
    }
    if (to.length() > 254 || !EMAIL.matcher(to).matches()) throw new IllegalArgumentException("Enter a valid email address.");
    try {
      mail.sendTest(to);
    } catch (IllegalStateException e) {
      throw new ResponseStatusException(
          mail.isEnabled() ? HttpStatus.BAD_GATEWAY : HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
    }
    return Map.of("sent", true, "to", to);
  }
}
