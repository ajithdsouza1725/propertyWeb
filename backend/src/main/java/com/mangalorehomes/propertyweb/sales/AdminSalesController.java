package com.mangalorehomes.propertyweb.sales;

import com.mangalorehomes.propertyweb.enquiries.EnquiryRepository;
import com.mangalorehomes.propertyweb.notifications.InAppNotificationService;
import com.mangalorehomes.propertyweb.notifications.MailNotificationService;
import com.mangalorehomes.propertyweb.security.SecurityUser;
import com.mangalorehomes.propertyweb.security.UserRole;
import com.mangalorehomes.propertyweb.security.UserStatus;
import com.mangalorehomes.propertyweb.users.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Admin: hand leads to the sales team, see each lead's history and the team's numbers. */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Transactional
public class AdminSalesController {
  private final EnquiryRepository enquiries;
  private final UserRepository users;
  private final LeadService leads;
  private final InAppNotificationService inApp;
  private final MailNotificationService mail;
  private final EntityManager em;

  public AdminSalesController(
      EnquiryRepository enquiries,
      UserRepository users,
      LeadService leads,
      InAppNotificationService inApp,
      MailNotificationService mail,
      EntityManager em) {
    this.enquiries = enquiries;
    this.users = users;
    this.leads = leads;
    this.inApp = inApp;
    this.mail = mail;
    this.em = em;
  }

  public record AssignSalesRequest(Long salesId) {}

  @PostMapping("/enquiries/{id}/assign-sales")
  public Object assignSales(
      @AuthenticationPrincipal SecurityUser p, @PathVariable Long id, @RequestBody AssignSalesRequest req) {
    var e = enquiries.findById(id).orElseThrow(() -> new IllegalArgumentException("Not found"));
    var propId = enquiries.findPropertyIdByEnquiryId(id);
    var title = propId == null ? null : enquiries.findPropertyTitleById(propId);
    if (req.salesId() == null) {
      e.assignedSales = null;
      e.salesAssignedAt = null;
      leads.log(e, p.id(), "ASSIGN", "Sales owner removed");
      enquiries.save(e);
      return Map.of("id", e.id, "assignedSalesId", "");
    }
    var info = leads.userInfo(req.salesId()).orElseThrow(() -> new IllegalArgumentException("Sales person not found"));
    if (!"sales".equals(info.role())) throw new IllegalArgumentException("That user is not on the sales team.");
    if (!"active".equals(info.status())) throw new IllegalArgumentException("That sales account is not active.");
    var name = info.fullName();
    var email = info.email();
    var sid = info.id();
    var s = em.getReference(com.mangalorehomes.propertyweb.users.UserEntity.class, sid);
    e.assignedSales = s;
    e.salesAssignedAt = Instant.now();
    leads.log(e, p.id(), "ASSIGN", "Assigned to " + name);
    enquiries.save(e);
    var t = title == null || title.isBlank() ? "a property" : "“" + title + "”";
    inApp.notifyUser(sid, "New lead for you", "Lead #" + e.id + " for " + t + ". Open Sales → My leads.");
    mail.sendPlain(email, "New lead #" + e.id, "Lead #" + e.id + " for " + t + " was assigned to you.\n\nOpen the Sales panel to call the buyer.");
    return Map.of("id", e.id, "assignedSalesId", sid, "assignedSalesName", name);
  }

  @GetMapping("/enquiries/{id}/history")
  @Transactional(readOnly = true)
  public Object history(@PathVariable Long id) {
    if (!enquiries.existsById(id)) throw new IllegalArgumentException("Not found");
    return leads.history(id);
  }

  public record ActivityRequest(@NotBlank String kind, @Size(max = 2000) String body) {}

  @PostMapping("/enquiries/{id}/activities")
  public Object logActivity(
      @AuthenticationPrincipal SecurityUser p, @PathVariable Long id, @Valid @RequestBody ActivityRequest req) {
    var e = enquiries.findById(id).orElseThrow(() -> new IllegalArgumentException("Not found"));
    leads.logManual(e, p.id(), req.kind(), req.body());
    enquiries.save(e);
    return leads.history(id);
  }

  /** Active sales people, for the "assign to" picker. */
  @GetMapping("/sales-team/members")
  @Transactional(readOnly = true)
  public List<?> members() {
    return users.findAll().stream()
        .filter(u -> u.role == UserRole.sales && u.status == UserStatus.active)
        .map(u -> Map.of("id", u.id, "fullName", u.fullName))
        .toList();
  }

  @GetMapping("/sales-team")
  @Transactional(readOnly = true)
  public List<?> team() {
    var rows = enquiries.salesTeamStats(LeadService.today(), Instant.now().minus(30, ChronoUnit.DAYS));
    return rows.stream()
        .map(
            r -> {
              var m = new LinkedHashMap<String, Object>();
              m.put("id", ((Number) r[0]).longValue());
              m.put("fullName", r[1]);
              m.put("email", r[2]);
              m.put("phone", r[3]);
              m.put("status", r[4]);
              m.put("open", ((Number) r[5]).longValue());
              m.put("due", ((Number) r[6]).longValue());
              m.put("won", ((Number) r[7]).longValue());
              m.put("wonValue", r[8]);
              m.put("lost", ((Number) r[9]).longValue());
              m.put("replyHours30d", r[10] == null ? null : ((Number) r[10]).doubleValue());
              return m;
            })
        .toList();
  }

  /**
   * The four numbers from the plan, per week: enquiries, live listings (now, by locality),
   * time to first reply, plus other leads (contact, valuation, requirement, loan).
   */
  @GetMapping("/weekly-numbers")
  @Transactional(readOnly = true)
  public Object weekly() {
    var since = Instant.now().minus(8 * 7 + 7, ChronoUnit.DAYS);
    var weeks = new LinkedHashMap<String, Map<String, Object>>();
    for (Object[] r : enquiries.weeklyLeadNumbers(since)) {
      var m = new LinkedHashMap<String, Object>();
      m.put("week", r[0]);
      m.put("enquiries", ((Number) r[1]).longValue());
      m.put("siteVisits", ((Number) r[2]).longValue());
      m.put("replyHours", r[3] == null ? null : ((Number) r[3]).doubleValue());
      m.put("won", ((Number) r[4]).longValue());
      m.put("otherLeads", 0L);
      weeks.put((String) r[0], m);
    }
    @SuppressWarnings("unchecked")
    List<Object[]> other =
        em.createNativeQuery(
                """
                select to_char(date_trunc('week', created_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as wk, count(*)
                from contact_messages where created_at >= :since group by wk
                """)
            .setParameter("since", since)
            .getResultList();
    for (Object[] r : other) {
      var m =
          weeks.computeIfAbsent(
              (String) r[0],
              k -> {
                var x = new LinkedHashMap<String, Object>();
                x.put("week", k);
                x.put("enquiries", 0L);
                x.put("siteVisits", 0L);
                x.put("replyHours", null);
                x.put("won", 0L);
                return x;
              });
      m.put("otherLeads", ((Number) r[1]).longValue());
    }
    @SuppressWarnings("unchecked")
    List<Object[]> live =
        em.createNativeQuery(
                """
                select coalesce(l.name, 'No locality'), count(*) from properties p
                left join localities l on l.id = p.locality_id
                where p.approval_status = 'approved' and p.listing_status = 'active'
                group by 1 order by 2 desc, 1
                """)
            .getResultList();
    var result = new LinkedHashMap<String, Object>();
    result.put(
        "weeks",
        weeks.values().stream()
            .sorted((a, b) -> ((String) b.get("week")).compareTo((String) a.get("week")))
            .limit(8)
            .toList());
    result.put(
        "liveByLocality",
        live.stream().map(r -> Map.of("locality", r[0], "count", ((Number) r[1]).longValue())).toList());
    result.put("liveTotal", live.stream().mapToLong(r -> ((Number) r[1]).longValue()).sum());
    result.put("replyHours30d", enquiries.avgFirstReplyHours(null, Instant.now().minus(30, ChronoUnit.DAYS)));
    return result;
  }
}
