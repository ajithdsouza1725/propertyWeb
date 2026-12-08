package com.mangalorehomes.propertyweb.publicapi;

import com.mangalorehomes.propertyweb.properties.PropertyEntity;
import com.mangalorehomes.propertyweb.properties.PropertyRepository;
import com.mangalorehomes.propertyweb.publicapi.dto.PropertySummary;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Builds listing cards for a whole page in one extra query (cover photo + who posted it),
 * instead of one image query per card.
 */
@Component
public class SummaryAssembler {
  private final PropertyRepository properties;

  public SummaryAssembler(PropertyRepository properties) {
    this.properties = properties;
  }

  private record Extra(String postedBy, String thumbUrl) {}

  public List<PropertySummary> toSummaries(List<PropertyEntity> rows) {
    if (rows.isEmpty()) return List.of();
    Map<Long, Extra> extras = new HashMap<>();
    for (Object[] r : properties.listingCardExtras(rows.stream().map(p -> p.id).toList())) {
      extras.put(((Number) r[0]).longValue(), new Extra((String) r[1], (String) r[2]));
    }
    return rows.stream().map(p -> toSummary(p, extras.get(p.id))).toList();
  }

  public PropertySummary toSummary(PropertyEntity p) {
    return toSummaries(List.of(p)).get(0);
  }

  private static PropertySummary toSummary(PropertyEntity r, Extra extra) {
    return new PropertySummary(
        r.id,
        r.title,
        r.slug,
        r.purpose.name(),
        r.propertyType.name,
        r.propertyType.slug,
        r.locality == null ? null : r.locality.name,
        r.locality == null ? null : r.locality.slug,
        r.price,
        r.bedrooms,
        r.bathrooms,
        r.areaSqft,
        r.isFeatured,
        r.hasVerificationRecord(),
        r.locality != null && r.locality.isFeatured,
        extra == null ? null : extra.thumbUrl(),
        extra == null ? null : extra.postedBy(),
        r.createdAt,
        r.possessionStatus,
        r.createdAt != null
            && r.createdAt.isAfter(java.time.Instant.now().minus(java.time.Duration.ofDays(7))),
        r.listingCode,
        r.availableFrom);
  }
}
