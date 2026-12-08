package com.mangalorehomes.propertyweb.savedsearch;

import com.mangalorehomes.propertyweb.notifications.InAppNotificationService;
import com.mangalorehomes.propertyweb.notifications.MailNotificationService;
import com.mangalorehomes.propertyweb.properties.PropertyRepository;
import com.mangalorehomes.propertyweb.publicapi.PublicController;
import com.mangalorehomes.propertyweb.users.UserRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Every hour: for each saved search with alerts on, find live listings that match and were
 * added or updated since the last check, then send one in-app notification (and an email).
 */
@Component
public class SavedSearchAlertJob {
  private static final Logger log = LoggerFactory.getLogger(SavedSearchAlertJob.class);
  private final SavedSearchRepository searches;
  private final PublicController publicApi;
  private final PropertyRepository properties;
  private final UserRepository users;
  private final InAppNotificationService inApp;
  private final MailNotificationService mail;

  public SavedSearchAlertJob(
      SavedSearchRepository searches,
      PublicController publicApi,
      PropertyRepository properties,
      UserRepository users,
      InAppNotificationService inApp,
      MailNotificationService mail) {
    this.searches = searches;
    this.publicApi = publicApi;
    this.properties = properties;
    this.users = users;
    this.inApp = inApp;
    this.mail = mail;
  }

  @Scheduled(cron = "${app.saved-search.cron:0 15 * * * *}", zone = "Asia/Kolkata")
  @Transactional
  public void run() {
    int sent = 0;
    for (var s : searches.findByAlertsTrue()) {
      try {
        if (check(s)) sent++;
      } catch (RuntimeException ex) {
        log.warn("[saved-search] check failed for #{}: {}", s.id, ex.getMessage());
      }
    }
    if (sent > 0) log.info("[saved-search] Sent {} alerts.", sent);
  }

  /** Returns true when an alert was sent. */
  boolean check(SavedSearchEntity s) {
    var since = s.lastCheckedAt;
    var now = Instant.now();
    var f = SavedSearchQuery.parse(s.query);
    var page =
        publicApi.properties(
            f.get("purpose"),
            f.get("locality"),
            f.get("type"),
            f.get("q"),
            SavedSearchQuery.longOrNull(f.get("minPrice")),
            SavedSearchQuery.longOrNull(f.get("maxPrice")),
            SavedSearchQuery.intOrNull(f.get("minBedrooms")),
            null,
            SavedSearchQuery.intOrNull(f.get("minAreaSqft")),
            null,
            "newest",
            0,
            50);
    var ids = page.content().stream().map(p -> p.id()).toList();
    var fresh =
        properties.findAllById(ids).stream()
            .filter(p -> p.updatedAt != null && p.updatedAt.isAfter(since))
            .toList();
    s.lastCheckedAt = now;
    searches.save(s);
    if (fresh.isEmpty()) return false;

    var n = fresh.size();
    var first = fresh.get(0).title;
    var text =
        n == 1
            ? "“" + first + "” matches your saved search “" + s.name + "”."
            : n + " new or updated listings match your saved search “" + s.name + "”, including “" + first + "”.";
    inApp.notifyUser(s.userId, "New matches: " + s.name, text);
    users.findById(s.userId)
        .ifPresent(u -> mail.sendPlain(u.email, "New matches for " + s.name, text + "\n\nSee them: /listings?" + s.query));
    return true;
  }
}
