package com.mangalorehomes.propertyweb.config;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Guards against shipping development settings. With app.production=true the API refuses to
 * start on any problem below; otherwise it only logs warnings so local development still works.
 */
@Component
public class ProductionSafetyCheck {
  private static final Logger log = LoggerFactory.getLogger(ProductionSafetyCheck.class);
  static final String DEV_JWT_SECRET = "change-me-in-prod-change-me-in-prod-change-me";

  private final boolean production;
  private final String jwtSecret;
  private final boolean mailEnabled;
  private final String frontendBaseUrl;
  private final String corsOrigins;

  public ProductionSafetyCheck(
      @Value("${app.production:false}") boolean production,
      @Value("${app.security.jwt.secret}") String jwtSecret,
      @Value("${app.mail.enabled:false}") boolean mailEnabled,
      @Value("${app.mail.frontend-base-url:}") String frontendBaseUrl,
      @Value("${cors.allowedOrigins:}") String corsOrigins) {
    this.production = production;
    this.jwtSecret = jwtSecret;
    this.mailEnabled = mailEnabled;
    this.frontendBaseUrl = frontendBaseUrl;
    this.corsOrigins = corsOrigins;
    // Checked in the constructor so a bad production config never serves a request.
    if (production) {
      var problems = problems();
      if (!problems.isEmpty()) {
        throw new IllegalStateException("Unsafe production configuration:\n - " + String.join("\n - ", problems));
      }
    }
  }

  java.util.List<String> problems() {
    var out = new ArrayList<String>();
    if (jwtSecret == null || DEV_JWT_SECRET.equals(jwtSecret)) {
      out.add("JWT_SECRET is the public development default; anyone could forge admin tokens.");
    } else if (jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
      out.add("JWT_SECRET must be at least 32 characters.");
    }
    if (!mailEnabled) {
      out.add("MAIL_ENABLED is false; password-reset links would only be written to the log.");
    }
    if (frontendBaseUrl == null || frontendBaseUrl.contains("localhost")) {
      out.add("FRONTEND_BASE_URL points at localhost; email links would be broken.");
    }
    if (corsOrigins == null || corsOrigins.contains("localhost")) {
      out.add("CORS_ALLOWED_ORIGINS still contains localhost.");
    }
    return out;
  }

  @EventListener(ApplicationReadyEvent.class)
  void warnInDevelopment() {
    if (production) return;
    for (var p : problems()) log.warn("[dev settings] {} (fatal when APP_PRODUCTION=true)", p);
  }
}
