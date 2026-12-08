package com.mangalorehomes.propertyweb.auth;

import com.mangalorehomes.propertyweb.auth.dto.AuthResponse;
import com.mangalorehomes.propertyweb.messaging.PhoneNumbers;
import com.mangalorehomes.propertyweb.messaging.WhatsAppSender;
import com.mangalorehomes.propertyweb.security.JwtService;
import com.mangalorehomes.propertyweb.security.UserRole;
import com.mangalorehomes.propertyweb.security.UserStatus;
import com.mangalorehomes.propertyweb.users.UserEntity;
import com.mangalorehomes.propertyweb.users.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * WhatsApp one-time-code sign-in. Codes are 6 digits, valid 5 minutes, at most 5 guesses, and
 * only an HMAC-SHA256 (keyed with the JWT secret) of each code is stored.
 */
@Service
public class OtpService {
  private static final Logger log = LoggerFactory.getLogger(OtpService.class);
  static final String PURPOSE = "LOGIN";
  static final Duration VALID_FOR = Duration.ofMinutes(5);
  static final int RESEND_SECONDS = 60;
  static final int MAX_PER_HOUR_PHONE = 5;
  static final int MAX_PER_HOUR_IP = 20;
  static final int MAX_ATTEMPTS = 5;

  private final JdbcTemplate jdbc;
  private final WhatsAppSender whatsApp;
  private final UserRepository users;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwt;
  private final byte[] hmacKey;
  private final boolean devEcho;
  private final SecureRandom random = new SecureRandom();

  /** Thrown when the code is right but no account has this phone and no name was given. */
  public static class NeedsNameException extends RuntimeException {
    public NeedsNameException() {
      super("needsName");
    }
  }

  public OtpService(
      JdbcTemplate jdbc,
      WhatsAppSender whatsApp,
      UserRepository users,
      PasswordEncoder passwordEncoder,
      JwtService jwt,
      @Value("${app.security.jwt.secret}") String jwtSecret,
      @Value("${app.otp.dev-echo:false}") boolean devEcho,
      @Value("${app.production:false}") boolean production) {
    this.jdbc = jdbc;
    this.whatsApp = whatsApp;
    this.users = users;
    this.passwordEncoder = passwordEncoder;
    this.jwt = jwt;
    this.hmacKey = ("otp:" + jwtSecret).getBytes(StandardCharsets.UTF_8);
    // Echoing codes is a development convenience only; never in production.
    this.devEcho = devEcho && !production;
    if (devEcho && production) log.warn("[otp] OTP_DEV_ECHO ignored because APP_PRODUCTION=true");
  }

  public boolean devEchoEnabled() {
    return devEcho;
  }

  static String phoneOrThrow(String raw) {
    String p = PhoneNumbers.normalizeIndianMobile(raw);
    if (p == null) throw new IllegalArgumentException("Enter a valid 10-digit mobile number.");
    return p;
  }

  String hash(String phone, String code) {
    try {
      var mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(hmacKey, "HmacSHA256"));
      return HexFormat.of().formatHex(mac.doFinal((PURPOSE + ":" + phone + ":" + code).getBytes(StandardCharsets.UTF_8)));
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  private long count(String sql, Object... args) {
    Long n = jdbc.queryForObject(sql, Long.class, args);
    return n == null ? 0 : n;
  }

  /** Sends a new code. Returns {sent, expiresInSeconds, resendInSeconds[, devCode]}. */
  public Map<String, Object> request(String rawPhone, String ip) {
    String phone = phoneOrThrow(rawPhone);
    boolean viaWhatsApp = whatsApp.otpReady();
    if (!viaWhatsApp && !devEcho) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "WhatsApp login is not set up yet.");
    }

    var lastSent =
        jdbc.query(
            "select created_at from otp_codes where phone = ? and purpose = ? order by created_at desc limit 1",
            (rs, i) -> rs.getTimestamp(1).toInstant(), phone, PURPOSE);
    if (!lastSent.isEmpty()) {
      long since = Duration.between(lastSent.get(0), Instant.now()).toSeconds();
      if (since < RESEND_SECONDS) {
        throw new ResponseStatusException(
            HttpStatus.TOO_MANY_REQUESTS, "Please wait " + (RESEND_SECONDS - since) + " seconds before asking for another code.");
      }
    }
    if (count("select count(*) from otp_codes where phone = ? and created_at > now() - interval '1 hour'", phone)
        >= MAX_PER_HOUR_PHONE) {
      throw new ResponseStatusException(
          HttpStatus.TOO_MANY_REQUESTS, "Too many codes for this number. Please try again in an hour.");
    }
    if (ip != null
        && count("select count(*) from otp_codes where request_ip = ? and created_at > now() - interval '1 hour'", ip)
            >= MAX_PER_HOUR_IP) {
      throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many requests. Please try again later.");
    }

    String code = String.format("%06d", random.nextInt(1_000_000));
    // Only the newest code works: retire any earlier one still open.
    jdbc.update(
        "update otp_codes set consumed_at = now() where phone = ? and purpose = ? and consumed_at is null",
        phone, PURPOSE);
    jdbc.update(
        "insert into otp_codes (phone, code_hash, purpose, expires_at, request_ip) values (?, ?, ?, ?, ?)",
        phone, hash(phone, code), PURPOSE, Timestamp.from(Instant.now().plus(VALID_FOR)),
        ip == null ? null : ip.length() > 64 ? ip.substring(0, 64) : ip);

    var out = new LinkedHashMap<String, Object>();
    if (viaWhatsApp) {
      try {
        whatsApp.sendOtp(phone, code);
      } catch (WhatsAppSender.WhatsAppException e) {
        // The row stays (it still counts toward the limits) but can no longer be used.
        jdbc.update(
            "update otp_codes set consumed_at = now() where phone = ? and purpose = ? and consumed_at is null",
            phone, PURPOSE);
        throw new ResponseStatusException(
            HttpStatus.BAD_GATEWAY, "We could not send the code on WhatsApp. Please try again or sign in with your password.");
      }
    } else {
      log.info("[otp dev-echo] code for ******{}: {}", phone.substring(6), code);
      out.put("devCode", code);
    }
    out.put("sent", true);
    out.put("channel", viaWhatsApp ? "whatsapp" : "dev");
    out.put("expiresInSeconds", VALID_FOR.toSeconds());
    out.put("resendInSeconds", RESEND_SECONDS);
    return out;
  }

  private record Row(long id, String codeHash, Instant expiresAt, int attempts) {}

  /**
   * Checks the code and signs the person in (creating a buyer account when a name is given).
   * Deliberately not one transaction: a wrong guess must stay counted when the error is thrown.
   */
  public AuthResponse verify(String rawPhone, String rawCode, String fullName) {
    String phone = phoneOrThrow(rawPhone);
    String code = rawCode == null ? "" : rawCode.replaceAll("\\D", "");
    if (code.length() != 6) throw new IllegalArgumentException("Enter the 6-digit code.");

    List<Row> rows =
        jdbc.query(
            "select id, code_hash, expires_at, attempts from otp_codes "
                + "where phone = ? and purpose = ? and consumed_at is null order by created_at desc limit 1",
            (rs, i) -> new Row(rs.getLong(1), rs.getString(2), rs.getTimestamp(3).toInstant(), rs.getInt(4)),
            phone, PURPOSE);
    if (rows.isEmpty()) throw new IllegalArgumentException("This code has expired or was already used. Please ask for a new one.");
    Row row = rows.get(0);
    if (row.expiresAt().isBefore(Instant.now())) {
      throw new IllegalArgumentException("This code has expired or was already used. Please ask for a new one.");
    }
    // Count the attempt first (atomically), so parallel guesses cannot exceed the limit.
    int claimed =
        jdbc.update("update otp_codes set attempts = attempts + 1 where id = ? and attempts < ?", row.id(), MAX_ATTEMPTS);
    if (claimed == 0) {
      throw new ResponseStatusException(
          HttpStatus.TOO_MANY_REQUESTS, "Too many wrong codes. Please ask for a new code.");
    }
    boolean match =
        MessageDigest.isEqual(
            hash(phone, code).getBytes(StandardCharsets.US_ASCII), row.codeHash().getBytes(StandardCharsets.US_ASCII));
    if (!match) {
      int left = MAX_ATTEMPTS - (row.attempts() + 1);
      if (left <= 0) {
        throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many wrong codes. Please ask for a new code.");
      }
      throw new IllegalArgumentException("That code is not right. " + left + (left == 1 ? " try" : " tries") + " left.");
    }
    // A correct code does not use up a try (the name step may need it once more).
    jdbc.update("update otp_codes set attempts = attempts - 1 where id = ?", row.id());

    UserEntity user = findByPhone(phone);
    if (user == null) {
      String name = fullName == null ? "" : fullName.trim().replaceAll("\\s+", " ");
      if (name.isEmpty()) throw new NeedsNameException();
      if (name.length() < 2 || name.length() > 120) {
        throw new IllegalArgumentException("Please enter your full name (2–120 characters).");
      }
      user = new UserEntity();
      user.fullName = name;
      user.phone = phone;
      user.email = null;
      byte[] pw = new byte[32];
      random.nextBytes(pw);
      // Nobody knows this password; the person can set one later with "Forgot password".
      user.passwordHash = passwordEncoder.encode(Base64.getEncoder().encodeToString(pw));
      user.role = UserRole.buyer;
      user.status = UserStatus.active;
      user.isVerified = true; // the phone number was just proven over WhatsApp
      user = users.saveAndFlush(user);
      log.info("[otp] created buyer account #{} via WhatsApp sign-in", user.id);
    } else if (user.status != UserStatus.active) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account is not active. Please contact us.");
    }

    jdbc.update("update otp_codes set consumed_at = now() where id = ?", row.id());
    return new AuthResponse(jwt.createAccessToken(user.id, user.role));
  }

  private UserEntity findByPhone(String phone) {
    for (String candidate : List.of(phone, "+91" + phone, "91" + phone, "0" + phone, "+91 " + phone)) {
      var u = users.findByPhone(candidate);
      if (u.isPresent()) return u.get();
    }
    return null;
  }
}
