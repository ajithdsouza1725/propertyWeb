package com.mangalorehomes.propertyweb.savedsearch;

import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Listing filters stored as a query string; only known keys are kept. */
final class SavedSearchQuery {
  static final Set<String> KEYS =
      Set.of("purpose", "locality", "type", "q", "budget", "minPrice", "maxPrice", "minBedrooms", "minAreaSqft");

  private SavedSearchQuery() {}

  static Map<String, String> parse(String raw) {
    var out = new LinkedHashMap<String, String>();
    if (raw == null) return out;
    var s = raw.startsWith("?") ? raw.substring(1) : raw;
    for (var part : s.split("&")) {
      if (part.isBlank()) continue;
      var i = part.indexOf('=');
      var k = URLDecoder.decode(i < 0 ? part : part.substring(0, i), StandardCharsets.UTF_8);
      var v = i < 0 ? "" : URLDecoder.decode(part.substring(i + 1), StandardCharsets.UTF_8).trim();
      if (KEYS.contains(k) && !v.isEmpty() && v.length() <= 120) out.put(k, v);
    }
    return out;
  }

  static String normalize(String raw) {
    var m = parse(raw);
    if (m.isEmpty()) throw new IllegalArgumentException("Pick at least one filter before saving a search.");
    var sb = new StringBuilder();
    m.forEach(
        (k, v) -> {
          if (sb.length() > 0) sb.append('&');
          sb.append(k).append('=').append(URLEncoder.encode(v, StandardCharsets.UTF_8));
        });
    return sb.toString();
  }

  static Long longOrNull(String v) {
    try {
      return v == null ? null : Long.parseLong(v);
    } catch (NumberFormatException e) {
      return null;
    }
  }

  static Integer intOrNull(String v) {
    try {
      return v == null ? null : Integer.parseInt(v);
    } catch (NumberFormatException e) {
      return null;
    }
  }
}
