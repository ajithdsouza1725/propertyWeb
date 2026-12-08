package com.mangalorehomes.propertyweb.messaging;

import com.mangalorehomes.propertyweb.notifications.InAppNotificationService;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Hourly automatic lead follow-ups (IST, 09:00–20:00 for the scheduled run):
 *
 * <ul>
 *   <li>Visit yesterday and still VISIT_SCHEDULED: the sales owner gets "call them" and, when the
 *       WhatsApp template is set, the buyer gets a "how did the visit go?" message.
 *   <li>Open lead with no activity for 3 days: a reminder to the sales owner (admins when
 *       unassigned) and, when set, a gentle WhatsApp nudge to the buyer.
 * </ul>
 *
 * enquiries.auto_visit_followup_at / auto_nudge_at are claimed atomically before anything is
 * sent, so a condition is acted on once even if two servers run the job. Every action is logged
 * in the lead history as an AUTO activity.
 */
@Component
public class FollowUpJob {
  private static final Logger log = LoggerFactory.getLogger(FollowUpJob.class);
  static final ZoneId IST = ZoneId.of("Asia/Kolkata");
  static final int STALE_DAYS = 3;
  /** Buyers on leads older than this are not nudged on WhatsApp (staff are still reminded). */
  static final int BUYER_NUDGE_MAX_AGE_DAYS = 60;

  private final JdbcTemplate jdbc;
  private final InAppNotificationService inApp;
  private final WhatsAppSender whatsApp;
  private final boolean enabled;

  public FollowUpJob(
      JdbcTemplate jdbc,
      InAppNotificationService inApp,
      WhatsAppSender whatsApp,
      @Value("${app.followups.enabled:true}") boolean enabled) {
    this.jdbc = jdbc;
    this.inApp = inApp;
    this.whatsApp = whatsApp;
    this.enabled = enabled;
  }

  public boolean isEnabled() {
    return enabled;
  }

  @Scheduled(cron = "0 5 * * * *", zone = "Asia/Kolkata") // every hour at :05 IST
  public void scheduled() {
    if (!enabled) return;
    int hour = LocalTime.now(IST).getHour();
    if (hour < 9 || hour >= 20) return; // nobody gets messages at night
    try {
      var r = run(null);
      if (((Number) r.get("visitFollowups")).intValue() + ((Number) r.get("nudges")).intValue() > 0) {
        log.info("[followups] {}", r);
      }
    } catch (RuntimeException e) {
      log.error("[followups] run failed", e);
    }
  }

  private record Lead(long id, String name, String phone, Long salesId, String salesName, String title, Instant createdAt, Instant lastActivity) {}

  /** Runs both checks now. {@code onlyLeadId} limits the run to one lead (testing). */
  public Map<String, Object> run(Long onlyLeadId) {
    int[] wa = {0, 0}; // sent, failed
    int visits = visitFollowups(onlyLeadId, wa);
    int nudges = staleNudges(onlyLeadId, wa);
    var out = new LinkedHashMap<String, Object>();
    out.put("visitFollowups", visits);
    out.put("nudges", nudges);
    out.put("whatsappSent", wa[0]);
    out.put("whatsappFailed", wa[1]);
    out.put("whatsappConfigured", whatsApp.isConfigured());
    out.put("scheduledEnabled", enabled);
    return out;
  }

  private static final String LEAD_COLUMNS =
      "e.id, e.name, e.phone, e.assigned_sales_id, s.full_name, p.title, e.created_at ";
  private static final String LEAD_JOINS =
      "from enquiries e left join properties p on p.id = e.property_id left join users s on s.id = e.assigned_sales_id ";

  private Lead mapLead(java.sql.ResultSet rs, boolean withLast) throws java.sql.SQLException {
    long sid = rs.getLong(4);
    Long salesId = rs.wasNull() ? null : sid;
    Timestamp last = withLast ? rs.getTimestamp(8) : null;
    return new Lead(
        rs.getLong(1), rs.getString(2), rs.getString(3), salesId, rs.getString(5), rs.getString(6),
        rs.getTimestamp(7).toInstant(), last == null ? null : last.toInstant());
  }

  // ── (a) Visit yesterday ─────────────────────────────────────

  private int visitFollowups(Long onlyLeadId, int[] wa) {
    LocalDate yesterday = LocalDate.now(IST).minusDays(1);
    String sql =
        "select " + LEAD_COLUMNS + LEAD_JOINS
            + "where e.stage = 'VISIT_SCHEDULED' and e.visit_date = ? "
            + "and (e.auto_visit_followup_at is null "
            + "  or e.auto_visit_followup_at < (e.visit_date::timestamp at time zone 'Asia/Kolkata'))"
            + (onlyLeadId == null ? "" : " and e.id = ?")
            + " order by e.id limit 500";
    List<Lead> leads =
        onlyLeadId == null
            ? jdbc.query(sql, (rs, i) -> mapLead(rs, false), java.sql.Date.valueOf(yesterday))
            : jdbc.query(sql, (rs, i) -> mapLead(rs, false), java.sql.Date.valueOf(yesterday), onlyLeadId);
    int done = 0;
    for (var l : leads) {
      int claimed =
          jdbc.update(
              "update enquiries set auto_visit_followup_at = now() where id = ? and stage = 'VISIT_SCHEDULED' "
                  + "and (auto_visit_followup_at is null "
                  + "  or auto_visit_followup_at < (visit_date::timestamp at time zone 'Asia/Kolkata'))",
              l.id());
      if (claimed == 0) continue;
      done++;
      String who = display(l.name());
      var notes = new ArrayList<String>();
      String title = "Visit yesterday — call " + who;
      String msg = "Lead #" + l.id() + " · " + propertyLabel(l.title()) + ". Ask how the visit went and log the call.";
      if (l.salesId() != null) {
        inApp.notifyUser(l.salesId(), title, msg, "/sales/leads/" + l.id());
        notes.add("reminded " + display(l.salesName()) + " to call");
      } else {
        for (Long admin : adminIds()) inApp.notifyUser(admin, title, msg + " (No sales owner yet.)", "/admin/enquiries");
        notes.add("reminded admins (no sales owner)");
      }
      if (whatsApp.followupReady()) {
        try {
          whatsApp.sendFollowup(l.phone(), l.name(), l.title());
          wa[0]++;
          notes.add("WhatsApp check-in sent to buyer");
        } catch (WhatsAppSender.WhatsAppException e) {
          wa[1]++;
          notes.add("WhatsApp to buyer failed: " + e.getMessage());
        }
      }
      logActivity(l.id(), "Automatic visit check-in: " + String.join("; ", notes) + ".");
    }
    return done;
  }

  // ── (b) No activity for 3 days ─────────────────────────────

  private int staleNudges(Long onlyLeadId, int[] wa) {
    String sql =
        "select * from (select " + LEAD_COLUMNS + ", "
            + "  greatest(e.created_at, coalesce((select max(a.created_at) from enquiry_activities a "
            + "    where a.enquiry_id = e.id and a.kind <> 'AUTO'), e.created_at)) as last_activity, "
            + "  e.auto_nudge_at "
            + LEAD_JOINS
            + "where e.stage not in ('WON','LOST')"
            + (onlyLeadId == null ? "" : " and e.id = ?")
            + ") x where x.last_activity < now() - make_interval(days => " + STALE_DAYS + ") "
            + "and (x.auto_nudge_at is null or x.auto_nudge_at < x.last_activity) order by x.id limit 500";
    List<Lead> leads =
        onlyLeadId == null
            ? jdbc.query(sql, (rs, i) -> mapLead(rs, true))
            : jdbc.query(sql, (rs, i) -> mapLead(rs, true), onlyLeadId);
    if (leads.isEmpty()) return 0;

    // Group staff reminders so a backlog becomes one alert per person, not one per lead.
    var byRecipient = new LinkedHashMap<Long, List<Lead>>();
    var adminIds = adminIds();
    var buyerCutoff = Instant.now().minus(java.time.Duration.ofDays(BUYER_NUDGE_MAX_AGE_DAYS));
    int done = 0;
    for (var l : leads) {
      int claimed =
          jdbc.update(
              "update enquiries set auto_nudge_at = now() where id = ? and stage not in ('WON','LOST') "
                  + "and (auto_nudge_at is null or auto_nudge_at < ?)",
              l.id(), Timestamp.from(l.lastActivity()));
      if (claimed == 0) continue;
      done++;
      var notes = new ArrayList<String>();
      if (l.salesId() != null) {
        byRecipient.computeIfAbsent(l.salesId(), k -> new ArrayList<>()).add(l);
        notes.add("reminded " + display(l.salesName()));
      } else {
        for (Long a : adminIds) byRecipient.computeIfAbsent(a, k -> new ArrayList<>()).add(l);
        notes.add("reminded admins (no sales owner)");
      }
      if (whatsApp.nudgeReady() && l.createdAt().isAfter(buyerCutoff)) {
        try {
          whatsApp.sendNudge(l.phone(), l.name(), l.title());
          wa[0]++;
          notes.add("gentle WhatsApp sent to buyer");
        } catch (WhatsAppSender.WhatsAppException e) {
          wa[1]++;
          notes.add("WhatsApp to buyer failed: " + e.getMessage());
        }
      }
      logActivity(l.id(), "Automatic reminder — no activity for " + STALE_DAYS + " days: " + String.join("; ", notes) + ".");
    }

    for (var entry : byRecipient.entrySet()) {
      long uid = entry.getKey();
      var list = entry.getValue();
      boolean admin = adminIds.contains(uid);
      if (list.size() == 1) {
        var l = list.get(0);
        inApp.notifyUser(
            uid,
            "No activity for " + STALE_DAYS + " days — " + display(l.name()),
            "Lead #" + l.id() + " · " + propertyLabel(l.title()) + ". Call or message them today.",
            admin ? "/admin/enquiries" : "/sales/leads/" + l.id());
      } else {
        var names = list.stream().limit(3).map(l -> display(l.name())).toList();
        String more = list.size() > 3 ? " and " + (list.size() - 3) + " more" : "";
        inApp.notifyUser(
            uid,
            list.size() + " leads need a follow-up",
            "No activity for " + STALE_DAYS + "+ days: " + String.join(", ", names) + more + ".",
            admin ? "/admin/enquiries" : "/sales/leads");
      }
    }
    return done;
  }

  private List<Long> adminIds() {
    return jdbc.queryForList("select id from users where role = 'admin' and status = 'active' order by id", Long.class);
  }

  private void logActivity(long enquiryId, String body) {
    jdbc.update(
        "insert into enquiry_activities (enquiry_id, user_id, kind, body, created_at) values (?, null, 'AUTO', ?, now())",
        enquiryId, body.length() > 2000 ? body.substring(0, 2000) : body);
  }

  private static String propertyLabel(String s) {
    return s == null || s.isBlank() ? "property enquiry" : s.trim();
  }

  private static String display(String s) {
    return s == null || s.isBlank() ? "the buyer" : s.trim();
  }
}
