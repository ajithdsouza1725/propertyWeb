package com.mangalorehomes.propertyweb.cms;

import java.util.Map;
import java.util.Set;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/cms")
public class PublicCmsController {
  private static final Set<String> PUBLIC = Set.of("homepage", "settings", "seo", "privacy", "terms", "fees", "team");

  private final CmsSectionRepository cms;

  public PublicCmsController(CmsSectionRepository cms) {
    this.cms = cms;
  }

  @GetMapping("/{section}")
  public Map<String, Object> get(@PathVariable String section) {
    var key = section == null ? "" : section.trim().toLowerCase();
    if (!PUBLIC.contains(key)) {
      throw new IllegalArgumentException("Unknown section.");
    }
    Map<String, Object> payload = cms.findById(key).map(e -> e.payload).orElse(Map.of());
    return "team".equals(key) ? withoutTeamPhones(payload) : payload;
  }

  /** Team phone numbers are for internal use: never send them to the public site. */
  private static Map<String, Object> withoutTeamPhones(Map<String, Object> payload) {
    var out = new java.util.LinkedHashMap<String, Object>(payload);
    if (payload.get("members") instanceof java.util.List<?> members) {
      var cleaned = new java.util.ArrayList<Object>();
      for (Object m : members) {
        if (m instanceof Map<?, ?> member) {
          var copy = new java.util.LinkedHashMap<Object, Object>(member);
          copy.remove("phone");
          cleaned.add(copy);
        } else {
          cleaned.add(m);
        }
      }
      out.put("members", cleaned);
    }
    return out;
  }
}
