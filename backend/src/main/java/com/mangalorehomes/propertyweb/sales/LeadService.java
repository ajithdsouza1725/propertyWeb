package com.mangalorehomes.propertyweb.sales;

import com.mangalorehomes.propertyweb.enquiries.EnquiryEntity;
import com.mangalorehomes.propertyweb.enquiries.EnquiryStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * Shared lead (enquiry) logic for the admin CRM and the sales panel: pipeline moves,
 * the activity log and "time to first reply".
 */
@Service
public class LeadService {
  public static final ZoneId IST = ZoneId.of("Asia/Kolkata");
  public static final List<String> STAGES =
      List.of("NEW", "CONTACTED", "VISIT_SCHEDULED", "NEGOTIATION", "WON", "LOST");
  /** Kinds a person can log by hand. STAGE and ASSIGN are written by the system. */
  public static final Set<String> MANUAL_KINDS = Set.of("NOTE", "CALL", "WHATSAPP", "EMAIL", "VISIT");
  private static final Set<String> CONTACT_KINDS = Set.of("CALL", "WHATSAPP", "EMAIL", "VISIT");
  public static final Set<String> VISIT_SLOTS = Set.of("morning", "afternoon", "evening");

  private final EnquiryActivityRepository activities;
  private final jakarta.persistence.EntityManager em;

  public LeadService(EnquiryActivityRepository activities, jakarta.persistence.EntityManager em) {
    this.activities = activities;
    this.em = em;
  }

  /** Scalar user lookup. Entities can come back as lazy proxies whose public fields read null. */
  public record UserInfo(Long id, String fullName, String email, String role, String status) {}

  public java.util.Optional<UserInfo> userInfo(Long id) {
    if (id == null) return java.util.Optional.empty();
    var rows =
        em.createQuery(
                "select u.fullName, u.email, u.role, u.status from UserEntity u where u.id = :id", Object[].class)
            .setParameter("id", id)
            .getResultList();
    if (rows.isEmpty()) return java.util.Optional.empty();
    var r = rows.get(0);
    return java.util.Optional.of(
        new UserInfo(id, (String) r[0], (String) r[1], r[2] == null ? null : r[2].toString(), r[3] == null ? null : r[3].toString()));
  }

  public static LocalDate today() {
    return LocalDate.now(IST);
  }

  public static LocalDate parseDate(String raw, String label) {
    if (raw == null || raw.isBlank()) return null;
    try {
      return LocalDate.parse(raw.trim());
    } catch (DateTimeParseException ex) {
      throw new IllegalArgumentException("Invalid " + label + ".");
    }
  }

  public void log(EnquiryEntity e, Long userId, String kind, String body) {
    var a = new EnquiryActivityEntity();
    a.enquiryId = e.id;
    a.userId = userId;
    a.kind = kind;
    a.body = body == null || body.isBlank() ? null : body.trim();
    a.createdAt = Instant.now();
    activities.save(a);
    if (e.firstContactedAt == null && (CONTACT_KINDS.contains(kind) || isContactStage(kind, body))) {
      e.firstContactedAt = a.createdAt;
    }
    e.updatedAt = Instant.now();
  }

  private static boolean isContactStage(String kind, String body) {
    return "STAGE".equals(kind) && body != null && !body.endsWith("→ NEW") && !body.endsWith("→ LOST");
  }

  /** A note, call, WhatsApp, email or visit logged by a person. */
  public void logManual(EnquiryEntity e, Long userId, String kind, String body) {
    var k = kind == null ? "" : kind.trim().toUpperCase(Locale.ROOT);
    if (!MANUAL_KINDS.contains(k)) throw new IllegalArgumentException("Invalid activity type.");
    if (body != null && body.length() > 2000) throw new IllegalArgumentException("Note is too long.");
    if ("NOTE".equals(k) && (body == null || body.isBlank())) {
      throw new IllegalArgumentException("Write a note first.");
    }
    log(e, userId, k, body);
  }

  public record PipelineChange(
      String stage,
      String notes,
      boolean replaceNotes,
      String followUpOn,
      BigDecimal dealValue,
      String visitDate,
      String visitSlot,
      boolean updateVisit) {}

  /** Moves a lead through the pipeline and records what changed in its history. */
  public void applyPipeline(EnquiryEntity e, Long userId, PipelineChange c) {
    var stage = c.stage() == null ? "" : c.stage().trim().toUpperCase(Locale.ROOT);
    if (!STAGES.contains(stage)) throw new IllegalArgumentException("Invalid stage.");
    if (c.dealValue() != null && c.dealValue().signum() < 0) {
      throw new IllegalArgumentException("Deal value cannot be negative.");
    }
    var follow = parseDate(c.followUpOn(), "follow-up date");
    var closed = stage.equals("WON") || stage.equals("LOST");

    if (c.updateVisit()) {
      var visit = parseDate(c.visitDate(), "visit date");
      var slot = c.visitSlot() == null || c.visitSlot().isBlank() ? null : c.visitSlot().trim().toLowerCase(Locale.ROOT);
      if (slot != null && !VISIT_SLOTS.contains(slot)) throw new IllegalArgumentException("Invalid visit slot.");
      if (!Objects.equals(visit, e.visitDate) || !Objects.equals(slot, e.visitSlot)) {
        e.visitDate = visit;
        e.visitSlot = visit == null ? null : slot;
        log(e, userId, "VISIT", visit == null ? "Visit cleared" : "Visit set for " + visit + (slot == null ? "" : " (" + slot + ")"));
      }
    }

    if (!stage.equals(e.stage)) {
      log(e, userId, "STAGE", label(e.stage) + " → " + stage);
    }
    e.stage = stage;
    if (c.replaceNotes()) {
      e.adminNotes = c.notes() == null || c.notes().isBlank() ? null : c.notes().trim();
    }
    e.followUpOn = closed ? null : follow;
    e.dealValue = stage.equals("WON") ? c.dealValue() : null;
    if (closed && e.status != EnquiryStatus.CLOSED) e.status = EnquiryStatus.CLOSED;
    if (!closed && e.status == EnquiryStatus.CLOSED) {
      e.status = e.assignedSeller != null || e.assignedAt != null ? EnquiryStatus.ASSIGNED : EnquiryStatus.NEW;
    }
    e.updatedAt = Instant.now();
  }

  private static String label(String stage) {
    return stage == null ? "NEW" : stage;
  }

  /** History of a lead, newest first, with the name of whoever logged each entry. */
  public List<Map<String, Object>> history(Long enquiryId) {
    var rows = activities.findByEnquiryIdOrderByCreatedAtDesc(enquiryId);
    var names = new HashMap<Long, String>();
    for (var a : rows) {
      if (a.userId != null && !names.containsKey(a.userId)) {
        names.put(a.userId, userInfo(a.userId).map(UserInfo::fullName).orElse("Former user"));
      }
    }
    return rows.stream()
        .map(
            a -> {
              var m = new LinkedHashMap<String, Object>();
              m.put("id", a.id);
              m.put("kind", a.kind);
              m.put("body", a.body);
              m.put("createdAt", a.createdAt);
              m.put("by", a.userId == null ? "System" : names.get(a.userId));
              return (Map<String, Object>) m;
            })
        .toList();
  }

  /**
   * One lead as a JSON row. Property and sales owner must be fetched with the entity
   * (entity graph): public fields on a lazy proxy read as null.
   */
  public Map<String, Object> row(EnquiryEntity e) {
    var m = new LinkedHashMap<String, Object>();
    m.put("id", e.id);
    m.put("status", e.status == null ? null : e.status.name());
    m.put("stage", e.stage);
    m.put("source", e.source);
    m.put("createdAt", e.createdAt);
    m.put("updatedAt", e.updatedAt);
    m.put("propertyId", e.property == null ? null : e.property.id);
    m.put("propertyTitle", e.property == null ? null : e.property.title);
    m.put("propertySlug", e.property == null ? null : e.property.slug);
    m.put("propertyPrice", e.property == null ? null : e.property.price);
    m.put("buyerName", e.name);
    m.put("buyerPhone", e.phone);
    m.put("buyerEmail", e.email);
    m.put("message", e.message);
    m.put("notes", e.adminNotes);
    m.put("followUpOn", e.followUpOn);
    m.put("visitDate", e.visitDate);
    m.put("visitSlot", e.visitSlot);
    m.put("dealValue", e.dealValue);
    m.put("assignedSalesId", e.assignedSales == null ? null : e.assignedSales.id);
    m.put("assignedSalesName", e.assignedSales == null ? null : e.assignedSales.fullName);
    m.put("salesAssignedAt", e.salesAssignedAt);
    m.put("firstContactedAt", e.firstContactedAt);
    var today = today();
    var open = !"WON".equals(e.stage) && !"LOST".equals(e.stage);
    m.put("overdue", open && e.followUpOn != null && e.followUpOn.isBefore(today));
    m.put("dueToday", open && e.followUpOn != null && e.followUpOn.isEqual(today));
    return m;
  }
}
