package com.mangalorehomes.propertyweb.properties;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PropertyRepository extends JpaRepository<PropertyEntity, Long> {

  /** Live or not, listings whose price differs from the last price buyers were alerted about. */
  @Query("select p from PropertyEntity p left join fetch p.user where p.alertedPrice is null or p.alertedPrice <> p.price")
  List<PropertyEntity> findWithUnalertedPrice();

  /** All listings with their owner loaded (scheduled jobs read owner ids outside a web request). */
  @Query("select p from PropertyEntity p left join fetch p.user")
  List<PropertyEntity> findAllWithOwner();

  /** Featured listings whose paid/limited period has ended. */
  @Query("select p from PropertyEntity p left join fetch p.user where p.isFeatured = true and p.featuredUntil is not null and p.featuredUntil < :now")
  List<PropertyEntity> findFeaturedEndedBefore(@Param("now") java.time.Instant now);
  long countByApprovalStatus(ApprovalStatus approvalStatus);

  long countByUserId(Long userId);

  // Admin "all properties" list reads locality, propertyType, and seller (user) —
  // override findAll to pre-fetch these so public-field access doesn't return null.
  @EntityGraph(attributePaths = {"propertyType", "locality", "user"})
  @Override
  List<PropertyEntity> findAll();

  // Admin single-property detail reads all three associations too.
  // JPQL (not em.find) so the soft-delete @SQLRestriction applies: deleted listings are "not found".
  @EntityGraph(attributePaths = {"propertyType", "locality", "user"})
  @Query("select p from PropertyEntity p where p.id = :id")
  @Override
  Optional<PropertyEntity> findById(@Param("id") Long id);

  // findBySlug is used by the public property-detail endpoint (PublicController)
  // and for slug-uniqueness checks in seller create/update. Pre-fetching
  // propertyType + locality is required for the public detail JSON;
  // the small uniqueness-check overhead is acceptable.
  @EntityGraph(attributePaths = {"propertyType", "locality"})
  Optional<PropertyEntity> findBySlug(String slug);

  /** Card extras for a page of listings: [id, poster role, cover image url]. One query per page. */
  @Query(
      value =
          """
          select p.id, u.role,
                 (select i.image_url from property_images i
                   where i.property_id = p.id order by i.sort_order, i.id limit 1)
            from properties p join users u on u.id = p.user_id
           where p.id in (:ids)
          """,
      nativeQuery = true)
  List<Object[]> listingCardExtras(@Param("ids") Collection<Long> ids);

  /** Slug owner including soft-deleted listings (their slugs stay reserved). */
  @org.springframework.data.jpa.repository.Query(
      value = "select id from properties where slug = :slug limit 1", nativeQuery = true)
  Optional<Long> findAnyIdBySlug(@org.springframework.data.repository.query.Param("slug") String slug);

  // Seller edit/detail reads propertyType.id/slug and locality.id/slug via
  // public-field access — pre-fetch to avoid LAZY-proxy nulls.
  @EntityGraph(attributePaths = {"propertyType", "locality"})
  Optional<PropertyEntity> findByIdAndUserId(Long id, Long userId);

  @Query(
      value =
          """
      select p from PropertyEntity p
      join fetch p.propertyType pt
      left join fetch p.locality l
      where (:purpose is null or p.purpose = :purpose)
        and (:localitySlug is null or l.slug = :localitySlug)
        and (:typeSlug is null or pt.slug = :typeSlug)
        and (:q = '' or lower(p.title) like concat('%', :q, '%') or lower(p.listingCode) like concat('%', :q, '%'))
        and (:minPrice is null or p.price >= :minPrice)
        and (:maxPrice is null or p.price <= :maxPrice)
        and (:minBedrooms is null or p.bedrooms >= :minBedrooms)
        and (:maxBedrooms is null or p.bedrooms <= :maxBedrooms)
        and (:minAreaSqft is null or p.areaSqft >= :minAreaSqft)
        and (:maxAreaSqft is null or p.areaSqft <= :maxAreaSqft)
        and p.approvalStatus = com.mangalorehomes.propertyweb.properties.ApprovalStatus.approved
        and p.listingStatus = com.mangalorehomes.propertyweb.properties.ListingStatus.active
      """,
      countQuery =
          """
          select count(p) from PropertyEntity p
          join p.propertyType pt
          left join p.locality l
          where (:purpose is null or p.purpose = :purpose)
            and (:localitySlug is null or l.slug = :localitySlug)
            and (:typeSlug is null or pt.slug = :typeSlug)
            and (:q = '' or lower(p.title) like concat('%', :q, '%') or lower(p.listingCode) like concat('%', :q, '%'))
            and (:minPrice is null or p.price >= :minPrice)
            and (:maxPrice is null or p.price <= :maxPrice)
            and (:minBedrooms is null or p.bedrooms >= :minBedrooms)
            and (:maxBedrooms is null or p.bedrooms <= :maxBedrooms)
            and (:minAreaSqft is null or p.areaSqft >= :minAreaSqft)
            and (:maxAreaSqft is null or p.areaSqft <= :maxAreaSqft)
            and p.approvalStatus = com.mangalorehomes.propertyweb.properties.ApprovalStatus.approved
            and p.listingStatus = com.mangalorehomes.propertyweb.properties.ListingStatus.active
          """)
  Page<PropertyEntity> publicSearchPage(
      @Param("purpose") PropertyPurpose purpose,
      @Param("localitySlug") String localitySlug,
      @Param("typeSlug") String typeSlug,
      @Param("q") String q,
      @Param("minPrice") Long minPrice,
      @Param("maxPrice") Long maxPrice,
      @Param("minBedrooms") Integer minBedrooms,
      @Param("maxBedrooms") Integer maxBedrooms,
      @Param("minAreaSqft") Integer minAreaSqft,
      @Param("maxAreaSqft") Integer maxAreaSqft,
      Pageable pageable);

  List<PropertyEntity> findByUserIdOrderByCreatedAtDesc(Long userId);

  // Seller "My listings": list/detail views read locality.name/slug and
  // propertyType.slug via public-field access; pre-fetch to avoid LAZY-proxy nulls.
  @EntityGraph(attributePaths = {"propertyType", "locality"})
  Page<PropertyEntity> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

  @EntityGraph(attributePaths = {"propertyType", "locality"})
  Page<PropertyEntity> findByUserIdAndTitleContainingIgnoreCase(Long userId, String title, Pageable pageable);

  /** Seller "My listings" search: title or listing code (RR-2026-0042). q must be lower-case. */
  @EntityGraph(attributePaths = {"propertyType", "locality"})
  @Query(
      value =
          """
          select p from PropertyEntity p
          where p.user.id = :userId
            and (lower(p.title) like concat('%', :q, '%') or lower(p.listingCode) like concat('%', :q, '%'))
          """,
      countQuery =
          """
          select count(p) from PropertyEntity p
          where p.user.id = :userId
            and (lower(p.title) like concat('%', :q, '%') or lower(p.listingCode) like concat('%', :q, '%'))
          """)
  Page<PropertyEntity> searchMine(@Param("userId") Long userId, @Param("q") String q, Pageable pageable);

  @Query(
      """
      select distinct p from PropertyEntity p
      join fetch p.propertyType pt
      left join fetch p.locality l
      where p.id in :ids
        and p.approvalStatus = com.mangalorehomes.propertyweb.properties.ApprovalStatus.approved
        and p.listingStatus = com.mangalorehomes.propertyweb.properties.ListingStatus.active
      """)
  List<PropertyEntity> findPublicActiveByIdIn(@Param("ids") Collection<Long> ids);

  /**
   * Price-per-sqft spread of live listings like this one: [count, p25, median, p75].
   * Pass localityId null for city-wide. Excludes the listing itself and rows without area.
   */
  @Query(
      value =
          """
          select count(*),
                 percentile_cont(0.25) within group (order by p.price::float8 / p.area_sqft),
                 percentile_cont(0.5) within group (order by p.price::float8 / p.area_sqft),
                 percentile_cont(0.75) within group (order by p.price::float8 / p.area_sqft)
            from properties p
           where p.deleted_at is null
             and p.approval_status = 'approved'
             and p.listing_status = 'active'
             and p.purpose = :purpose
             and p.property_type_id = :typeId
             and p.area_sqft > 0
             and p.price > 0
             and p.id <> :excludeId
             and (cast(:localityId as bigint) is null or p.locality_id = cast(:localityId as bigint))
          """,
      nativeQuery = true)
  List<Object[]> pricePerSqftStats(
      @Param("purpose") String purpose,
      @Param("typeId") Long typeId,
      @Param("localityId") Long localityId,
      @Param("excludeId") Long excludeId);

  /**
   * Facts for the public price check of a live (approved, active, not deleted) listing:
   * [id, purpose, propertyTypeId, localityId, price, areaSqft, localityName]. Empty when not live.
   */
  @Query(
      value =
          """
          select p.id, p.purpose, p.property_type_id, p.locality_id, p.price, p.area_sqft, l.name
            from properties p
            left join localities l on l.id = p.locality_id
           where p.slug = :slug
             and p.deleted_at is null
             and p.approval_status = 'approved'
             and p.listing_status = 'active'
           limit 1
          """,
      nativeQuery = true)
  List<Object[]> findLivePriceFactsBySlug(@Param("slug") String slug);

  /**
   * Seller-entered listing extras of a live listing, read from extra_fields as text:
   * [facing, ageYears, maintenancePerMonth, floorNumber, totalFloors, tourUrl]. Empty when not live.
   */
  @Query(
      value =
          """
          select coalesce(p.extra_fields ->> 'facing', p.facing),
                 coalesce(p.extra_fields ->> 'ageYears', p.property_age::text),
                 p.extra_fields ->> 'maintenancePerMonth',
                 coalesce(p.extra_fields ->> 'floorNumber', p.floor_number::text),
                 coalesce(p.extra_fields ->> 'totalFloors', p.total_floors::text),
                 p.extra_fields ->> 'tourUrl'
            from properties p
           where p.slug = :slug
             and p.deleted_at is null
             and p.approval_status = 'approved'
             and p.listing_status = 'active'
           limit 1
          """,
      nativeQuery = true)
  List<Object[]> findLiveListingExtrasBySlug(@Param("slug") String slug);

  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query("update PropertyEntity p set p.viewsCount = p.viewsCount + 1 where p.id = :id")
  int incrementViewsCountById(@Param("id") Long id);
}

