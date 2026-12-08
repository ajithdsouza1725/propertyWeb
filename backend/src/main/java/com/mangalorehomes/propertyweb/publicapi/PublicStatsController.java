package com.mangalorehomes.propertyweb.publicapi;

import jakarta.persistence.EntityManager;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Site-wide trust numbers and per-locality area guides, counted straight from the database. */
@RestController
@RequestMapping("/api/public")
@Transactional(readOnly = true)
public class PublicStatsController {
  private final EntityManager em;

  public PublicStatsController(EntityManager em) {
    this.em = em;
  }

  /**
   * Growing trust stats for the home page. Enquiries handled = enquiries past the NEW stage;
   * site visits arranged = enquiries with a visit date, or at VISIT_SCHEDULED or a later stage.
   */
  @GetMapping("/stats")
  public Map<String, Object> stats() {
    Object[] p =
        (Object[])
            em.createNativeQuery(
                    """
                    select count(*),
                           count(*) filter (where p.is_verified and p.verified_at is not null),
                           count(distinct p.locality_id)
                      from properties p
                     where p.approval_status = 'approved' and p.listing_status = 'active'
                       and p.deleted_at is null
                    """)
                .getSingleResult();
    Object[] e =
        (Object[])
            em.createNativeQuery(
                    """
                    select count(*) filter (where e.stage <> 'NEW'),
                           count(*) filter (where e.visit_date is not null
                                              or e.stage in ('VISIT_SCHEDULED', 'NEGOTIATION', 'WON'))
                      from enquiries e
                    """)
                .getSingleResult();
    var out = new LinkedHashMap<String, Object>();
    out.put("liveListings", asLong(p[0]));
    out.put("verifiedListings", asLong(p[1]));
    out.put("enquiriesHandled", asLong(e[0]));
    out.put("siteVisitsArranged", asLong(e[1]));
    out.put("localitiesCovered", asLong(p[2]));
    return out;
  }

  /**
   * Area guide for one active locality plus price ranges from its live listings: sale price per
   * sq ft (sale listings with an area) and monthly rent.
   */
  @GetMapping("/localities/{slug}/guide")
  public Map<String, Object> guide(@PathVariable String slug) {
    var rows =
        em.createNativeQuery(
                """
                select l.name, l.slug, l.guide_intro, l.schools, l.hospitals, l.commute, l.upcoming
                  from localities l
                 where l.slug = :slug and l.is_active
                """)
            .setParameter("slug", slug)
            .getResultList();
    if (rows.isEmpty()) throw new IllegalArgumentException("Not found");
    Object[] l = (Object[]) rows.get(0);

    Object[] s =
        (Object[])
            em.createNativeQuery(
                    """
                    select count(*),
                           min(round(p.price::numeric / p.area_sqft)) filter (where p.purpose in ('sell', 'buy') and p.area_sqft > 0 and p.price > 0),
                           max(round(p.price::numeric / p.area_sqft)) filter (where p.purpose in ('sell', 'buy') and p.area_sqft > 0 and p.price > 0),
                           count(*) filter (where p.purpose in ('sell', 'buy') and p.area_sqft > 0 and p.price > 0),
                           min(p.price) filter (where p.purpose = 'rent' and p.price > 0),
                           max(p.price) filter (where p.purpose = 'rent' and p.price > 0),
                           count(*) filter (where p.purpose = 'rent' and p.price > 0)
                      from properties p
                      join localities l on l.id = p.locality_id
                     where l.slug = :slug
                       and p.approval_status = 'approved' and p.listing_status = 'active'
                       and p.deleted_at is null
                    """)
                .setParameter("slug", slug)
                .getSingleResult();

    var out = new LinkedHashMap<String, Object>();
    out.put("name", l[0]);
    out.put("slug", l[1]);
    out.put("guideIntro", l[2]);
    out.put("schools", l[3]);
    out.put("hospitals", l[4]);
    out.put("commute", l[5]);
    out.put("upcoming", l[6]);
    var prices = new LinkedHashMap<String, Object>();
    prices.put("liveListings", asLong(s[0]));
    prices.put("minPerSqft", asNullableLong(s[1]));
    prices.put("maxPerSqft", asNullableLong(s[2]));
    prices.put("perSqftCount", asLong(s[3]));
    prices.put("minRent", asNullableLong(s[4]));
    prices.put("maxRent", asNullableLong(s[5]));
    prices.put("rentCount", asLong(s[6]));
    out.put("prices", prices);
    return out;
  }

  private static long asLong(Object o) {
    return o == null ? 0L : ((Number) o).longValue();
  }

  private static Long asNullableLong(Object o) {
    return o == null ? null : ((Number) o).longValue();
  }
}
