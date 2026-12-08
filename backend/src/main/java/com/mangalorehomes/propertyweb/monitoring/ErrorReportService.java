package com.mangalorehomes.propertyweb.monitoring;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Stores browser crashes and unexpected server errors for the admin "Site errors" page. The same
 * error (same source, message and top of stack) is counted on one row, so a crash loop cannot
 * fill the database. Never throws: monitoring must not break the request it is reporting on.
 */
@Service
public class ErrorReportService {
  private static final Logger log = LoggerFactory.getLogger(ErrorReportService.class);
  static final int MAX_ROWS = 500;

  private final JdbcTemplate jdbc;

  public ErrorReportService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public void record(String source, String message, String detail, String url, String userAgent) {
    try {
      String msg = cut(message == null || message.isBlank() ? "(no message)" : message, 1000);
      String det = cut(detail, 8000);
      String fp = fingerprint(source, msg, det);
      jdbc.update(
          """
          insert into error_reports (fingerprint, source, message, detail, url, user_agent)
          values (?, ?, ?, ?, ?, ?)
          on conflict (fingerprint) do update
            set count = error_reports.count + 1, last_seen = now(),
                url = excluded.url, user_agent = excluded.user_agent
          """,
          fp, source, msg, det, cut(url, 1000), cut(userAgent, 400));
      // Keep only the newest MAX_ROWS distinct errors.
      jdbc.update(
          "delete from error_reports where id in (select id from error_reports order by last_seen desc offset ?)",
          MAX_ROWS);
    } catch (RuntimeException e) {
      log.warn("[errors] could not store error report: {}", e.toString());
    }
  }

  public List<Map<String, Object>> latest(int limit) {
    return jdbc.queryForList(
        "select id, source, message, detail, url, user_agent as \"userAgent\", count,"
            + " first_seen as \"firstSeen\", last_seen as \"lastSeen\""
            + " from error_reports order by last_seen desc limit ?",
        Math.max(1, Math.min(limit, MAX_ROWS)));
  }

  public Map<String, Object> summary() {
    return jdbc.queryForMap(
        "select count(*) as \"distinct\", coalesce(sum(count),0) as \"total\","
            + " count(*) filter (where last_seen > now() - interval '24 hours') as \"last24h\""
            + " from error_reports");
  }

  public int delete(Long id) {
    return id == null ? jdbc.update("delete from error_reports") : jdbc.update("delete from error_reports where id = ?", id);
  }

  /** Groups by source + message + first two stack lines (ignores line/column noise in URLs). */
  static String fingerprint(String source, String message, String detail) {
    String top = "";
    if (detail != null) {
      var lines = detail.lines().map(String::trim).filter(l -> !l.isEmpty()).limit(3).toList();
      top = String.join("|", lines).replaceAll(":\\d+(:\\d+)?\\)?", "");
    }
    String key = source + "\n" + message.replaceAll("\\d{3,}", "#") + "\n" + top;
    try {
      var md = MessageDigest.getInstance("SHA-256");
      return HexFormat.of().formatHex(md.digest(key.getBytes(StandardCharsets.UTF_8)));
    } catch (Exception e) {
      return Integer.toHexString(key.hashCode());
    }
  }

  static String cut(String s, int max) {
    if (s == null) return null;
    return s.length() <= max ? s : s.substring(0, max);
  }
}
