package com.mangalorehomes.propertyweb.properties;

import com.mangalorehomes.propertyweb.notifications.InAppNotificationService;
import com.mangalorehomes.propertyweb.notifications.MailNotificationService;
import com.mangalorehomes.propertyweb.saved.SavedPropertyRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Every 15 minutes:
 * <ul>
 *   <li><b>Price-drop alerts</b>: when a live listing's price is lower than the last price its
 *       savers were told about, everyone who saved it gets an in-app/push alert (and an email when
 *       mail is on). Prices are compared only while the listing is live, so a price edit waiting for
 *       admin review alerts people once it is approved, not before.</li>
 *   <li><b>Featured period end</b>: featured placement with an end date is switched off when the
 *       date passes, and the owner is told.</li>
 * </ul>
 */
@Component
public class ListingAlertsJob {
  private static final Logger log = LoggerFactory.getLogger(ListingAlertsJob.class);

  private final PropertyRepository properties;
  private final SavedPropertyRepository saved;
  private final InAppNotificationService inApp;
  private final MailNotificationService mail;
  private final String frontendBaseUrl;

  public ListingAlertsJob(
      PropertyRepository properties,
      SavedPropertyRepository saved,
      InAppNotificationService inApp,
      MailNotificationService mail,
      @Value("${app.mail.frontend-base-url:http://localhost:3000}") String frontendBaseUrl) {
    this.properties = properties;
    this.saved = saved;
    this.inApp = inApp;
    this.mail = mail;
    this.frontendBaseUrl = frontendBaseUrl.replaceAll("/$", "");
  }

  @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT2M")
  @Transactional
  public Map<String, Object> run() {
    int alerts = sendPriceDropAlerts();
    int unfeatured = endFeaturedPeriods();
    var out = new LinkedHashMap<String, Object>();
    out.put("priceDropAlerts", alerts);
    out.put("featuredEnded", unfeatured);
    return out;
  }

  int sendPriceDropAlerts() {
    int sent = 0;
    for (var p : properties.findWithUnalertedPrice()) {
      if (p.price == null) continue;
      // First sighting (new listing or just after the upgrade): remember the price, alert no one.
      if (p.alertedPrice == null) {
        p.alertedPrice = p.price;
        properties.save(p);
        continue;
      }
      boolean live = p.approvalStatus == ApprovalStatus.approved && p.listingStatus == ListingStatus.active;
      if (!live) continue; // wait until the new price is actually on the site
      long before = p.alertedPrice;
      long now = p.price;
      p.alertedPrice = now;
      properties.save(p);
      if (now >= before) continue; // price went up: just remember it

      String path = "/property/" + p.slug;
      String title = "Price dropped";
      String msg = "\"" + p.title + "\" is now " + inr(now) + " (was " + inr(before) + ").";
      for (var s : saved.findAllByPropertyId(p.id)) {
        var u = s.user;
        if (u == null || u.id == null) continue;
        if (p.user != null && u.id.equals(p.user.id)) continue; // not the owner
        inApp.notifyUser(u.id, title, msg, path);
        mail.sendPlain(u.email, "Price dropped: " + p.title, msg + "\n\nSee it: " + frontendBaseUrl + path);
        sent++;
      }
      log.info("[price-drop] #{} {} -> {}; alerted savers", p.id, before, now);
    }
    return sent;
  }

  int endFeaturedPeriods() {
    var ended = properties.findFeaturedEndedBefore(Instant.now());
    for (var p : ended) {
      p.isFeatured = false;
      p.featuredUntil = null;
      p.updatedAt = Instant.now();
      properties.save(p);
      if (p.user != null && p.user.id != null) {
        inApp.notifyUser(
            p.user.id,
            "Featured period ended",
            "\"" + p.title + "\" is no longer featured on the home page. Contact us to feature it again.");
      }
    }
    if (!ended.isEmpty()) log.info("[featured] Ended featured period for {} listings.", ended.size());
    return ended.size();
  }

  /** ₹ in lakh/crore, the way buyers in India read prices: 85,00,000 → "₹85 L", 1,25,00,000 → "₹1.25 Cr". */
  static String inr(long rupees) {
    if (rupees >= 1_00_00_000L) return "₹" + trim(rupees / 1_00_00_000d) + " Cr";
    if (rupees >= 1_00_000L) return "₹" + trim(rupees / 1_00_000d) + " L";
    return "₹" + String.format(java.util.Locale.ROOT, "%,d", rupees);
  }

  private static String trim(double v) {
    String s = String.format(java.util.Locale.ROOT, "%.2f", v);
    return s.replaceAll("\\.?0+$", "");
  }
}
