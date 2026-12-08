package com.mangalorehomes.propertyweb.publicapi;

import com.mangalorehomes.propertyweb.properties.PropertyRepository;
import jakarta.persistence.EntityManager;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Map pins and price trends, built from live listing data. */
@RestController
@RequestMapping("/api/public")
@Transactional(readOnly = true)
public class InsightsController {
  private final EntityManager em;
  private final PropertyRepository properties;

  public InsightsController(EntityManager em, PropertyRepository properties) {
    this.em = em;
    this.properties = properties;
  }

  private static final String LIVE =
      "p.approval_status = 'approved' and p.listing_status = 'active' and p.deleted_at is null";

  /** Live listings that have coordinates, for the map explorer. Capped at 500 pins. */
  @GetMapping("/map")
  public List<Map<String, Object>> mapPins(
      @RequestParam(required = false) String purpose,
      @RequestParam(required = false) String type,
      @RequestParam(required = false) String locality) {
    String purposeSql = null;
    if ("rent".equalsIgnoreCase(purpose)) purposeSql = "rent";
    else if ("buy".equalsIgnoreCase(purpose) || "sell".equalsIgnoreCase(purpose)) purposeSql = "sell";

    var q =
        em.createNativeQuery(
            """
            select p.id, p.slug, p.title, p.price, p.purpose,
                   coalesce(p.latitude, l.latitude + (mod(p.id, 7) - 3) * 0.0016),
                   coalesce(p.longitude, l.longitude + (mod(p.id / 7, 7) - 3) * 0.0016),
                   p.bedrooms,
                   l.name, pt.name,
                   (select i.image_url from property_images i
                     where i.property_id = p.id order by i.sort_order, i.id limit 1)
              from properties p
              left join localities l on l.id = p.locality_id
              join property_types pt on pt.id = p.property_type_id
             where %s
               and coalesce(p.latitude, l.latitude) is not null and coalesce(p.longitude, l.longitude) is not null
               and (cast(:purpose as text) is null or p.purpose = cast(:purpose as text)
                    or (cast(:purpose as text) = 'sell' and p.purpose = 'buy'))
               and (cast(:type as text) is null or pt.slug = cast(:type as text))
               and (cast(:loc as text) is null or l.slug = cast(:loc as text))
             order by p.is_featured desc, p.created_at desc
             limit 500
            """
                .formatted(LIVE));
    q.setParameter("purpose", purposeSql);
    q.setParameter("type", blankToNull(type));
    q.setParameter("loc", blankToNull(locality));
    List<Map<String, Object>> out = new ArrayList<>();
    for (Object row : q.getResultList()) {
      Object[] r = (Object[]) row;
      var m = new LinkedHashMap<String, Object>();
      m.put("id", ((Number) r[0]).longValue());
      m.put("slug", r[1]);
      m.put("title", r[2]);
      m.put("price", r[3] == null ? null : ((Number) r[3]).longValue());
      m.put("purpose", r[4]);
      m.put("lat", ((Number) r[5]).doubleValue());
      m.put("lng", ((Number) r[6]).doubleValue());
      m.put("bedrooms", r[7]);
      m.put("locality", r[8]);
      m.put("propertyType", r[9]);
      m.put("thumbUrl", r[10]);
      out.add(m);
    }
    return out;
  }

  /**
   * Price trend for a locality (or the whole city with slug "all"): per month over the last
   * 12 months, the average asking price per sq ft for sale listings and the average monthly
   * rent, from listings approved in that month.
   */
  @GetMapping("/localities/{slug}/trends")
  public Map<String, Object> trends(@PathVariable String slug) {
    String loc = "all".equalsIgnoreCase(slug) ? null : slug;
    var q =
        em.createNativeQuery(
            """
            with months as (
              select generate_series(
                       date_trunc('month', now() at time zone 'Asia/Kolkata') - interval '11 months',
                       date_trunc('month', now() at time zone 'Asia/Kolkata'),
                       interval '1 month')::date as m
            ), rows as (
              select date_trunc('month', p.created_at at time zone 'Asia/Kolkata')::date as m,
                     p.purpose, p.price, p.area_sqft
                from properties p
                left join localities l on l.id = p.locality_id
               where p.approval_status = 'approved' and p.deleted_at is null
                 and (cast(:loc as text) is null or l.slug = cast(:loc as text))
                 and p.created_at >= now() - interval '12 months'
            )
            select to_char(months.m, 'YYYY-MM'),
                   round(avg(r.price::numeric / nullif(r.area_sqft, 0))
                         filter (where r.purpose in ('sell', 'buy') and r.area_sqft > 0 and r.area_sqft < 20000)),
                   count(*) filter (where r.purpose in ('sell', 'buy')),
                   round(avg(r.price) filter (where r.purpose = 'rent')),
                   count(*) filter (where r.purpose = 'rent')
              from months left join rows r on r.m = months.m
             group by months.m
             order by months.m
            """);
    q.setParameter("loc", loc);
    List<Map<String, Object>> months = new ArrayList<>();
    for (Object row : q.getResultList()) {
      Object[] r = (Object[]) row;
      var m = new LinkedHashMap<String, Object>();
      m.put("month", r[0]);
      m.put("salePerSqft", r[1] == null ? null : ((Number) r[1]).longValue());
      m.put("saleCount", ((Number) r[2]).intValue());
      m.put("avgRent", r[3] == null ? null : ((Number) r[3]).longValue());
      m.put("rentCount", ((Number) r[4]).intValue());
      months.add(m);
    }

    var now =
        em.createNativeQuery(
            """
            select round(avg(p.price::numeric / nullif(p.area_sqft, 0))
                         filter (where p.purpose in ('sell', 'buy') and p.area_sqft > 0 and p.area_sqft < 20000)),
                   round(avg(p.price) filter (where p.purpose = 'rent')),
                   count(*) filter (where p.purpose in ('sell', 'buy')),
                   count(*) filter (where p.purpose = 'rent')
              from properties p left join localities l on l.id = p.locality_id
             where %s and (cast(:loc as text) is null or l.slug = cast(:loc as text))
            """
                .formatted(LIVE));
    now.setParameter("loc", loc);
    Object[] c = (Object[]) now.getSingleResult();
    var current = new LinkedHashMap<String, Object>();
    current.put("salePerSqft", c[0] == null ? null : ((Number) c[0]).longValue());
    current.put("avgRent", c[1] == null ? null : ((Number) c[1]).longValue());
    current.put("liveForSale", ((Number) c[2]).intValue());
    current.put("liveForRent", ((Number) c[3]).intValue());

    var out = new LinkedHashMap<String, Object>();
    out.put("locality", loc);
    out.put("current", current);
    out.put("months", months);
    return out;
  }

  /**
   * Buyer-facing price check for a live listing: where its price per sq ft sits against
   * comparable live listings (same purpose and type; same locality when it has at least 3,
   * otherwise city-wide). Same comparable logic as the seller price-insight. 404 unless live.
   */
  @GetMapping("/properties/{slug}/price-insight")
  public Map<String, Object> priceInsight(@PathVariable String slug) {
    var rows = properties.findLivePriceFactsBySlug(slug);
    if (rows == null || rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found");
    Object[] f = rows.get(0);
    long id = ((Number) f[0]).longValue();
    String purpose = f[1] == null ? "sell" : f[1].toString();
    Long typeId = f[2] == null ? null : ((Number) f[2]).longValue();
    Long localityId = f[3] == null ? null : ((Number) f[3]).longValue();
    Long price = f[4] == null ? null : ((Number) f[4]).longValue();
    Integer area = f[5] == null ? null : ((Number) f[5]).intValue();
    String localityName = f[6] == null ? null : f[6].toString();

    String scope = "locality";
    Object[] stats = null;
    if (localityId != null && typeId != null) {
      stats = firstRow(properties.pricePerSqftStats(purpose, typeId, localityId, id));
    }
    if (stats == null || statCount(stats) < 3) {
      scope = "city";
      stats = typeId == null ? null : firstRow(properties.pricePerSqftStats(purpose, typeId, null, id));
    }
    long n = stats == null ? 0 : statCount(stats);
    Double yourPerSqft =
        area != null && area > 0 && price != null && price > 0 ? round2((double) price / area) : null;

    var m = new LinkedHashMap<String, Object>();
    m.put("scope", scope);
    m.put("locality", "locality".equals(scope) ? localityName : null);
    m.put("purpose", purpose);
    m.put("comparableCount", n);
    m.put("yourPerSqft", yourPerSqft);
    if (n < 3) {
      m.put("medianPerSqft", null);
      m.put("lowPerSqft", null);
      m.put("highPerSqft", null);
      m.put("verdict", "not_enough_data");
      return m;
    }
    double low = ((Number) stats[1]).doubleValue();
    double median = ((Number) stats[2]).doubleValue();
    double high = ((Number) stats[3]).doubleValue();
    m.put("medianPerSqft", round2(median));
    m.put("lowPerSqft", round2(low));
    m.put("highPerSqft", round2(high));
    if (yourPerSqft == null) {
      m.put("verdict", "not_enough_data");
      return m;
    }
    m.put("verdict", yourPerSqft < round2(low) ? "below" : yourPerSqft > round2(high) ? "above" : "in_range");
    return m;
  }

  private static final java.util.Set<String> FACINGS =
      java.util.Set.of(
          "North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West");

  /**
   * Seller-entered extras of a live listing (from extra_fields), each checked and null when
   * missing or malformed: facing, ageYears (0 = new construction), maintenancePerMonth (INR),
   * floorNumber, totalFloors, tourUrl (https only). 404 unless the listing is live.
   */
  @GetMapping("/properties/{slug}/listing-details")
  public Map<String, Object> listingDetails(@PathVariable String slug) {
    var rows = properties.findLiveListingExtrasBySlug(slug);
    if (rows == null || rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found");
    Object[] r = rows.get(0);
    String facing = text(r[0]);
    Long age = wholeNumber(r[1], 0, 99);
    Long maintenance = wholeNumber(r[2], 0, 10_000_000);
    Long floor = wholeNumber(r[3], 0, 200);
    Long total = wholeNumber(r[4], 1, 200);
    if (floor != null && total != null && floor > total) {
      floor = null;
      total = null;
    }
    String tour = text(r[5]);
    if (tour != null && (!tour.regionMatches(true, 0, "https://", 0, 8) || tour.length() > 500 || tour.contains(" "))) {
      tour = null;
    }

    var m = new LinkedHashMap<String, Object>();
    m.put("facing", facing != null && FACINGS.contains(facing) ? facing : null);
    m.put("ageYears", age);
    m.put("maintenancePerMonth", maintenance != null && maintenance > 0 ? maintenance : null);
    m.put("floorNumber", floor);
    m.put("totalFloors", total);
    m.put("tourUrl", tour);
    return m;
  }

  private static String text(Object o) {
    if (o == null) return null;
    String s = o.toString().trim();
    return s.isEmpty() ? null : s;
  }

  private static Long wholeNumber(Object o, long min, long max) {
    String s = text(o);
    if (s == null) return null;
    try {
      double d = Double.parseDouble(s);
      if (d != Math.rint(d) || d < min || d > max) return null;
      return (long) d;
    } catch (NumberFormatException e) {
      return null;
    }
  }

  private static Object[] firstRow(List<Object[]> rows) {
    return rows == null || rows.isEmpty() ? null : rows.get(0);
  }

  private static long statCount(Object[] row) {
    return row[0] == null ? 0 : ((Number) row[0]).longValue();
  }

  private static double round2(double v) {
    return Math.round(v * 100.0) / 100.0;
  }

  private static String blankToNull(String s) {
    return s == null || s.isBlank() ? null : s.trim().toLowerCase(java.util.Locale.ROOT);
  }
}
