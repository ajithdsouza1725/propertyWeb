package com.mangalorehomes.propertyweb.savedsearch;

import com.mangalorehomes.propertyweb.security.SecurityUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** A buyer's saved searches. New matching listings send an in-app (and email) alert. */
@RestController
@RequestMapping("/api/account/saved-searches")
@PreAuthorize("hasRole('BUYER')")
@Transactional
public class SavedSearchController {
  static final int MAX_PER_USER = 20;
  private final SavedSearchRepository searches;

  public SavedSearchController(SavedSearchRepository searches) {
    this.searches = searches;
  }

  static Map<String, Object> row(SavedSearchEntity s) {
    var m = new LinkedHashMap<String, Object>();
    m.put("id", s.id);
    m.put("name", s.name);
    m.put("query", s.query);
    m.put("alerts", s.alerts);
    m.put("createdAt", s.createdAt);
    return m;
  }

  @GetMapping
  @Transactional(readOnly = true)
  public List<?> list(@AuthenticationPrincipal SecurityUser p) {
    return searches.findByUserIdOrderByCreatedAtDesc(p.id()).stream().map(SavedSearchController::row).toList();
  }

  public record CreateRequest(@NotBlank @Size(max = 120) String name, @NotBlank @Size(max = 1000) String query, Boolean alerts) {}

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public Object create(@AuthenticationPrincipal SecurityUser p, @Valid @RequestBody CreateRequest req) {
    if (searches.countByUserId(p.id()) >= MAX_PER_USER) {
      throw new IllegalArgumentException("You can keep up to " + MAX_PER_USER + " saved searches. Delete one first.");
    }
    var query = SavedSearchQuery.normalize(req.query());
    var s = new SavedSearchEntity();
    s.userId = p.id();
    s.name = req.name().trim();
    s.query = query;
    s.alerts = req.alerts() == null || req.alerts();
    s.lastCheckedAt = Instant.now();
    s.createdAt = Instant.now();
    return row(searches.save(s));
  }

  public record UpdateRequest(Boolean alerts, @Size(max = 120) String name) {}

  @PostMapping("/{id}")
  public Object update(@AuthenticationPrincipal SecurityUser p, @PathVariable Long id, @RequestBody UpdateRequest req) {
    var s = searches.findByIdAndUserId(id, p.id()).orElseThrow(() -> new IllegalArgumentException("Not found"));
    if (req.alerts() != null) {
      if (req.alerts() && !s.alerts) s.lastCheckedAt = Instant.now(); // no flood of old matches
      s.alerts = req.alerts();
    }
    if (req.name() != null && !req.name().isBlank()) s.name = req.name().trim();
    return row(searches.save(s));
  }

  @DeleteMapping("/{id}")
  public Object delete(@AuthenticationPrincipal SecurityUser p, @PathVariable Long id) {
    var s = searches.findByIdAndUserId(id, p.id()).orElseThrow(() -> new IllegalArgumentException("Not found"));
    searches.delete(s);
    return Map.of("deleted", true);
  }
}
