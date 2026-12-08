package com.mangalorehomes.propertyweb.properties;

import com.mangalorehomes.propertyweb.notifications.InAppNotificationService;
import com.mangalorehomes.propertyweb.notifications.MailNotificationService;
import java.time.Duration;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Daily listing upkeep: a "still available?" reminder 7 days before a listing expires, and
 * marking listings expired once expires_at passes.
 */
@Component
public class ListingExpiryJob {
  private static final Logger log = LoggerFactory.getLogger(ListingExpiryJob.class);
  static final Duration REMIND_BEFORE = Duration.ofDays(7);

  private final PropertyRepository properties;
  private final InAppNotificationService inApp;
  private final MailNotificationService mail;
  private final String frontendBaseUrl;

  public ListingExpiryJob(
      PropertyRepository properties,
      InAppNotificationService inApp,
      MailNotificationService mail,
      @Value("${app.mail.frontend-base-url:http://localhost:3000}") String frontendBaseUrl) {
    this.properties = properties;
    this.inApp = inApp;
    this.mail = mail;
    this.frontendBaseUrl = frontendBaseUrl.replaceAll("/$", "");
  }

  @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Kolkata") // midnight IST daily
  @Transactional
  public void expireListings() {
    var now = Instant.now();
    var expired = properties.findAllWithOwner().stream()
        .filter(p -> p.approvalStatus == ApprovalStatus.approved)
        .filter(p -> p.listingStatus == ListingStatus.active)
        .filter(p -> p.expiresAt != null && p.expiresAt.isBefore(now))
        .toList();

    for (var p : expired) {
      p.listingStatus = ListingStatus.expired;
      p.updatedAt = now;
      properties.save(p);
      if (p.user != null && p.user.id != null) {
        inApp.notifyUser(
            p.user.id,
            "Listing expired",
            "\"" + p.title + "\" is no longer shown on the site. Renew it from My listings.");
      }
    }

    if (!expired.isEmpty()) {
      log.info("[expiry] Marked {} listings as expired.", expired.size());
    }
  }

  @Scheduled(cron = "0 0 10 * * *", zone = "Asia/Kolkata") // 10:00 IST daily
  @Transactional
  public void remindBeforeExpiry() {
    var now = Instant.now();
    var due = properties.findAllWithOwner().stream()
        .filter(p -> p.approvalStatus == ApprovalStatus.approved)
        .filter(p -> p.listingStatus == ListingStatus.active)
        .filter(p -> p.expiresAt != null && p.expiresAt.isAfter(now))
        .filter(p -> p.expiresAt.isBefore(now.plus(REMIND_BEFORE)))
        .filter(p -> p.expiryRemindedAt == null
            || p.expiryRemindedAt.isBefore(p.expiresAt.minus(Duration.ofDays(30))))
        .toList();

    for (var p : due) {
      p.expiryRemindedAt = now;
      properties.save(p);
      if (p.user == null || p.user.id == null) continue;
      long days = Math.max(1, Duration.between(now, p.expiresAt).toDays());
      String link = frontendBaseUrl + "/seller/properties";
      inApp.notifyUser(
          p.user.id,
          "Is your listing still available?",
          "\"" + p.title + "\" goes offline in " + days + " day(s). Tap \"Still available\" in My listings to keep it live.");
      if (p.user.email != null && !p.user.email.isBlank()) {
        mail.sendPlain(
            p.user.email,
            "Is \"" + p.title + "\" still available?",
            "Hello " + (p.user.fullName == null ? "" : p.user.fullName) + ",\n\n"
                + "Your listing \"" + p.title + "\" will be taken offline in " + days + " day(s).\n"
                + "If it is still available, open " + link + " and press \"Still available\" to keep it live for 90 more days.\n"
                + "If it is sold or rented, mark it so there and we will stop sending enquiries.\n\n"
                + "RohanReality");
      }
    }
    if (!due.isEmpty()) {
      log.info("[expiry] Sent {} still-available reminders.", due.size());
    }
  }
}
