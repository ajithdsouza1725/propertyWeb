package com.mangalorehomes.propertyweb.monitoring;

import com.mangalorehomes.propertyweb.api.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Browser error intake (public, rate limited) and the admin "Site errors" list. */
@RestController
public class ErrorReportController {
  private static final int MAX_PER_WINDOW = 20;
  private static final long WINDOW_MS = 10 * 60 * 1000;

  private final ErrorReportService reports;
  private final ConcurrentHashMap<String, long[]> ipHits = new ConcurrentHashMap<>();

  public ErrorReportController(ErrorReportService reports) {
    this.reports = reports;
  }

  public record ClientError(String message, String stack, String url, String digest) {}

  @PostMapping("/api/public/client-errors")
  public ResponseEntity<Void> clientError(@RequestBody ClientError body, HttpServletRequest req) {
    if (body != null && allow(RateLimiter.clientIp(req))) {
      String detail = body.stack();
      if (body.digest() != null && !body.digest().isBlank()) {
        detail = "digest " + ErrorReportService.cut(body.digest(), 64) + (detail == null ? "" : "\n" + detail);
      }
      reports.record("browser", body.message(), detail, body.url(), req.getHeader("User-Agent"));
    }
    return ResponseEntity.noContent().build();
  }

  @PreAuthorize("hasRole('ADMIN')")
  @GetMapping("/api/admin/error-reports")
  public Map<String, Object> list(@RequestParam(defaultValue = "200") int limit) {
    var out = new LinkedHashMap<String, Object>();
    out.put("summary", reports.summary());
    out.put("items", reports.latest(limit));
    return out;
  }

  @PreAuthorize("hasRole('ADMIN')")
  @DeleteMapping("/api/admin/error-reports/{id}")
  public Map<String, Object> delete(@PathVariable Long id) {
    return Map.of("deleted", reports.delete(id));
  }

  @PreAuthorize("hasRole('ADMIN')")
  @DeleteMapping("/api/admin/error-reports")
  public Map<String, Object> clear() {
    return Map.of("deleted", reports.delete(null));
  }

  private boolean allow(String ip) {
    long now = System.currentTimeMillis();
    long[] r = ipHits.compute(ip, (k, old) -> {
      if (old == null || now - old[1] > WINDOW_MS) return new long[] {1, now};
      old[0]++;
      return old;
    });
    if (ipHits.size() > 10_000) ipHits.clear(); // bound memory under abuse
    return r[0] <= MAX_PER_WINDOW;
  }
}
