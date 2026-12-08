package com.mangalorehomes.propertyweb.sales;

import com.mangalorehomes.propertyweb.api.PageResponse;
import com.mangalorehomes.propertyweb.enquiries.EnquiryEntity;
import com.mangalorehomes.propertyweb.enquiries.EnquiryRepository;
import com.mangalorehomes.propertyweb.security.SecurityUser;
import com.mangalorehomes.propertyweb.security.UserRole;
import jakarta.persistence.criteria.JoinType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Locale;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Sales panel: a sales person sees and works only the leads the admin assigned to them.
 * An admin calling these endpoints sees every lead (useful to preview the panel).
 */
@RestController
@RequestMapping("/api/sales")
@PreAuthorize("hasAnyRole('SALES','ADMIN')")
@Transactional
public class SalesController {
  private final EnquiryRepository enquiries;
  private final LeadService leads;
  private final jakarta.persistence.EntityManager em;

  public SalesController(EnquiryRepository enquiries, LeadService leads, jakarta.persistence.EntityManager em) {
    this.enquiries = enquiries;
    this.leads = leads;
    this.em = em;
  }

  /** Write, then re-read with property and owners fetched (managed proxies would read as null). */
  private Object saveAndReload(SecurityUser p, EnquiryEntity e) {
    enquiries.saveAndFlush(e);
    em.clear();
    return lead(p, e.id);
  }

  /** Null for admin (whole team), the user's id for a sales person. */
  private static Long scope(SecurityUser p) {
    return p.role() == UserRole.admin ? null : p.id();
  }

  private void checkOwner(SecurityUser p, Long id) {
    if (!enquiries.existsById(id)) throw new IllegalArgumentException("Not found");
    var sid = scope(p);
    if (sid != null && !sid.equals(enquiries.findAssignedSalesIdByEnquiryId(id))) {
      throw new AccessDeniedException("This lead is not assigned to you.");
    }
  }

  private EnquiryEntity ownedLead(SecurityUser p, Long id) {
    checkOwner(p, id);
    return enquiries.findById(id).orElseThrow(() -> new IllegalArgumentException("Not found"));
  }

  @GetMapping("/summary")
  @Transactional(readOnly = true)
  public Object summary(@AuthenticationPrincipal SecurityUser p) {
    var sid = scope(p);
    var today = LeadService.today();
    var counts = new LinkedHashMap<String, Long>();
    LeadService.STAGES.forEach(s -> counts.put(s, 0L));
    for (Object[] r : enquiries.countByStageForSales(sid)) counts.put((String) r[0], ((Number) r[1]).longValue());
    long won = counts.get("WON"), lost = counts.get("LOST");
    long open = counts.values().stream().mapToLong(Long::longValue).sum() - won - lost;
    var m = new LinkedHashMap<String, Object>();
    m.put("stages", counts);
    m.put("open", open);
    m.put("due", enquiries.countDueForSales(sid, today));
    m.put("visitsToday", enquiries.countVisitsForSales(sid, today, today));
    m.put("visitsWeek", enquiries.countVisitsForSales(sid, today, today.plusDays(6)));
    m.put("won", won);
    m.put("winRate", won + lost == 0 ? null : Math.round(won * 100.0 / (won + lost)));
    m.put("wonValue", enquiries.sumWonForSales(sid));
    m.put("replyHours30d", enquiries.avgFirstReplyHours(sid, Instant.now().minus(30, ChronoUnit.DAYS)));
    m.put("scope", sid == null ? "team" : "mine");
    return m;
  }

  /**
   * view: all | open | due (follow-up today or overdue) | visits (upcoming visits) | new (never contacted)
   */
  @GetMapping("/leads")
  @Transactional(readOnly = true)
  public PageResponse<?> leadsList(
      @AuthenticationPrincipal SecurityUser p,
      @RequestParam(defaultValue = "open") String view,
      @RequestParam(required = false) String stage,
      @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size) {
    var sid = scope(p);
    var today = LeadService.today();
    var v = view.trim().toLowerCase(Locale.ROOT);
    var st = stage == null ? "" : stage.trim().toUpperCase(Locale.ROOT);
    var qq = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);

    Specification<EnquiryEntity> spec =
        (root, query, cb) -> {
          var preds = new ArrayList<jakarta.persistence.criteria.Predicate>();
          if (sid != null) preds.add(cb.equal(root.get("assignedSales").get("id"), sid));
          var closed = root.get("stage").in("WON", "LOST");
          switch (v) {
            case "due" -> {
              preds.add(cb.not(closed));
              preds.add(cb.lessThanOrEqualTo(root.get("followUpOn"), today));
            }
            case "visits" -> {
              preds.add(cb.not(closed));
              preds.add(cb.greaterThanOrEqualTo(root.get("visitDate"), today));
            }
            case "new" -> preds.add(cb.isNull(root.get("firstContactedAt")));
            case "all" -> {}
            default -> preds.add(cb.not(closed));
          }
          if (!st.isEmpty() && LeadService.STAGES.contains(st)) preds.add(cb.equal(root.get("stage"), st));
          if (!qq.isEmpty()) {
            var prop = root.join("property", JoinType.LEFT);
            var like = "%" + qq + "%";
            preds.add(
                cb.or(
                    cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(cb.coalesce(root.get("phone"), "")), like),
                    cb.like(cb.lower(cb.coalesce(root.get("email"), "")), like),
                    cb.like(cb.lower(prop.get("title")), like)));
          }
          return cb.and(preds.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };

    Sort sort =
        switch (v) {
          case "due" -> Sort.by(Sort.Direction.ASC, "followUpOn").and(Sort.by(Sort.Direction.ASC, "id"));
          case "visits" -> Sort.by(Sort.Direction.ASC, "visitDate").and(Sort.by(Sort.Direction.ASC, "id"));
          default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    var pageable = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)), sort);
    var res = enquiries.findAll(spec, pageable);
    var content = res.getContent().stream().map(leads::row).toList();
    return new PageResponse<>(content, res.getTotalElements(), res.getTotalPages(), res.getNumber(), res.getSize());
  }

  @GetMapping("/leads/{id}")
  @Transactional(readOnly = true)
  public Object lead(@AuthenticationPrincipal SecurityUser p, @PathVariable Long id) {
    checkOwner(p, id);
    var e = enquiries.findDetailById(id).orElseThrow(() -> new IllegalArgumentException("Not found"));
    var m = leads.row(e);
    m.put("propertyLocality", e.property != null && e.property.locality != null ? e.property.locality.name : null);
    m.put("history", leads.history(id));
    return m;
  }

  public record PipelineRequest(
      @NotBlank String stage,
      @Size(max = 4000) String notes,
      String followUpOn,
      BigDecimal dealValue,
      String visitDate,
      String visitSlot) {}

  @PostMapping("/leads/{id}/pipeline")
  public Object pipeline(
      @AuthenticationPrincipal SecurityUser p, @PathVariable Long id, @Valid @RequestBody PipelineRequest req) {
    var e = ownedLead(p, id);
    leads.applyPipeline(
        e,
        p.id(),
        new LeadService.PipelineChange(
            req.stage(), req.notes(), req.notes() != null, req.followUpOn(), req.dealValue(),
            req.visitDate(), req.visitSlot(), true));
    return saveAndReload(p, e);
  }

  public record ActivityRequest(@NotBlank String kind, @Size(max = 2000) String body) {}

  @PostMapping("/leads/{id}/activities")
  public Object activity(
      @AuthenticationPrincipal SecurityUser p, @PathVariable Long id, @Valid @RequestBody ActivityRequest req) {
    var e = ownedLead(p, id);
    leads.logManual(e, p.id(), req.kind(), req.body());
    return saveAndReload(p, e);
  }
}
