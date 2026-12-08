package com.mangalorehomes.propertyweb.admin;

import com.mangalorehomes.propertyweb.messaging.FollowUpJob;
import com.mangalorehomes.propertyweb.properties.ListingAlertsJob;
import com.mangalorehomes.propertyweb.properties.ListingExpiryJob;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Run scheduled jobs on demand: listing upkeep (reminders, then expiry) and lead follow-ups. */
@RestController
@RequestMapping("/api/admin/jobs")
@PreAuthorize("hasRole('ADMIN')")
public class AdminJobsController {
  private final ListingExpiryJob listingJob;
  private final FollowUpJob followUps;
  private final ListingAlertsJob alerts;

  public AdminJobsController(ListingExpiryJob listingJob, FollowUpJob followUps, ListingAlertsJob alerts) {
    this.listingJob = listingJob;
    this.followUps = followUps;
    this.alerts = alerts;
  }

  /** Price-drop alerts to savers and ending featured periods (normally every 15 minutes). */
  @PostMapping("/listing-alerts")
  public Map<String, Object> listingAlerts() {
    return alerts.run();
  }

  /**
   * Run the lead follow-ups now (visit check-ins, 3-day reminders). Ignores the 09:00–20:00
   * window of the hourly run. {@code leadId} limits it to one lead.
   */
  @PostMapping("/followups")
  public Map<String, Object> followups(@RequestParam(required = false) Long leadId) {
    return followUps.run(leadId);
  }

  @PostMapping("/listing-upkeep")
  public Map<String, Object> listingUpkeep() {
    listingJob.remindBeforeExpiry();
    listingJob.expireListings();
    return Map.of("ok", true);
  }
}
