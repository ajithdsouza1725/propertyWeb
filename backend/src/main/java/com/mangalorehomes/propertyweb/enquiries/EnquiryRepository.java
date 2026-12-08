package com.mangalorehomes.propertyweb.enquiries;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EnquiryRepository
    extends JpaRepository<EnquiryEntity, Long>, JpaSpecificationExecutor<EnquiryEntity> {

  /** Returns the property_id for a given enquiry — avoids LAZY-proxy issues on public fields. */
  @Query("select e.property.id from EnquiryEntity e where e.id = :enquiryId")
  Long findPropertyIdByEnquiryId(@Param("enquiryId") Long enquiryId);

  /** Returns the property title for notification messages — scalar projection, no proxy. */
  @Query("select p.title from PropertyEntity p where p.id = :propertyId")
  String findPropertyTitleById(@Param("propertyId") Long propertyId);

  // NOTE: we intentionally do NOT override findById with @EntityGraph here.
  // The assign endpoint mutates assignedSeller, and an entity-graph that
  // pre-fetches it causes Hibernate session-cache conflicts on the role field
  // of the freshly-set seller. Instead, we read property title via a separate
  // query after save (see EnquiryController.assign).

  long countByStatus(EnquiryStatus status);

  @Query("select e.stage, count(e) from EnquiryEntity e group by e.stage")
  List<Object[]> countByStage();

  @Query("select coalesce(sum(e.dealValue), 0) from EnquiryEntity e where e.stage = 'WON'")
  java.math.BigDecimal sumWonDealValue();

  @Query("select count(e) from EnquiryEntity e where e.followUpOn <= :today and e.stage not in ('WON','LOST')")
  long countFollowUpsDue(@Param("today") java.time.LocalDate today);

  @Query("select count(e) from EnquiryEntity e where e.visitDate >= :today and e.stage not in ('WON','LOST')")
  long countUpcomingVisits(@Param("today") java.time.LocalDate today);

  long countByUserId(Long userId);

  void deleteAllByPropertyId(Long propertyId);

  // Seller-assigned leads: also pre-fetch property so list renders show title/slug.
  @EntityGraph(attributePaths = {"property"})
  @Query(
      """
      select e from EnquiryEntity e join e.property p
      where e.assignedSeller.id = :sellerId
        and (:q = '' or lower(p.title) like lower(concat('%', :q, '%'))
             or lower(e.name) like lower(concat('%', :q, '%')))
      """)
  Page<EnquiryEntity> pageAssignedToSeller(
      @Param("sellerId") Long sellerId, @Param("q") String q, Pageable pageable);

  @EntityGraph(attributePaths = {"property"})
  List<EnquiryEntity> findAllByPropertyIdOrderByCreatedAtDesc(Long propertyId);

  // Buyer's own enquiries: AccountController.myEnquiries reads property.id/title/slug
  // via public-field access → must pre-fetch or the response comes back with null fields.
  @EntityGraph(attributePaths = {"property"})
  Page<EnquiryEntity> findByUser_IdOrderByCreatedAtDesc(Long userId, Pageable pageable);

  // Admin enquiries list (spec-based). Override so we can attach an @EntityGraph
  // — otherwise EnquiryController reads e.property.id/title on a LAZY proxy and loses them.
  @Override
  @EntityGraph(attributePaths = {"property", "assignedSeller", "assignedSales"})
  Page<EnquiryEntity> findAll(Specification<EnquiryEntity> spec, Pageable pageable);

  @Override
  @EntityGraph(attributePaths = {"property", "assignedSeller", "assignedSales"})
  List<EnquiryEntity> findAll(Specification<EnquiryEntity> spec);

  /** Read-only detail view: property, locality and owners fetched up front. */
  @EntityGraph(attributePaths = {"property", "property.locality", "assignedSeller", "assignedSales"})
  @Query("select e from EnquiryEntity e where e.id = :id")
  java.util.Optional<EnquiryEntity> findDetailById(@Param("id") Long id);

  @Query("select e.assignedSales.id from EnquiryEntity e where e.id = :id")
  Long findAssignedSalesIdByEnquiryId(@Param("id") Long id);

  // ── Sales team numbers (native SQL; :salesId null = whole team) ──
  @Query(
      value =
          """
          select stage, count(*) from enquiries
          where (cast(:salesId as bigint) is null or assigned_sales_id = :salesId)
          group by stage
          """,
      nativeQuery = true)
  List<Object[]> countByStageForSales(@Param("salesId") Long salesId);

  @Query(
      value =
          """
          select count(*) from enquiries
          where (cast(:salesId as bigint) is null or assigned_sales_id = :salesId)
            and follow_up_on <= :today and stage not in ('WON','LOST')
          """,
      nativeQuery = true)
  long countDueForSales(@Param("salesId") Long salesId, @Param("today") java.time.LocalDate today);

  @Query(
      value =
          """
          select count(*) from enquiries
          where (cast(:salesId as bigint) is null or assigned_sales_id = :salesId)
            and visit_date >= :from and visit_date <= :to and stage not in ('WON','LOST')
          """,
      nativeQuery = true)
  long countVisitsForSales(
      @Param("salesId") Long salesId,
      @Param("from") java.time.LocalDate from,
      @Param("to") java.time.LocalDate to);

  @Query(
      value =
          """
          select coalesce(sum(deal_value), 0) from enquiries
          where (cast(:salesId as bigint) is null or assigned_sales_id = :salesId) and stage = 'WON'
          """,
      nativeQuery = true)
  java.math.BigDecimal sumWonForSales(@Param("salesId") Long salesId);

  /** Average hours from enquiry to first contact, for leads that came in since :since. */
  @Query(
      value =
          """
          select avg(extract(epoch from (first_contacted_at - created_at)) / 3600.0) from enquiries
          where (cast(:salesId as bigint) is null or assigned_sales_id = :salesId)
            and first_contacted_at is not null and created_at >= :since
          """,
      nativeQuery = true)
  Double avgFirstReplyHours(@Param("salesId") Long salesId, @Param("since") java.time.Instant since);

  /** Per sales person: open, due, won count, won value, lost, avg first reply (hours, last 30 days). */
  @Query(
      value =
          """
          select u.id, u.full_name, u.email, u.phone, u.status,
            count(e.id) filter (where e.stage not in ('WON','LOST')) as open_leads,
            count(e.id) filter (where e.follow_up_on <= :today and e.stage not in ('WON','LOST')) as due,
            count(e.id) filter (where e.stage = 'WON') as won,
            coalesce(sum(e.deal_value) filter (where e.stage = 'WON'), 0) as won_value,
            count(e.id) filter (where e.stage = 'LOST') as lost,
            avg(extract(epoch from (e.first_contacted_at - e.created_at)) / 3600.0)
              filter (where e.first_contacted_at is not null and e.created_at >= :since) as reply_hours
          from users u
          left join enquiries e on e.assigned_sales_id = u.id
          where u.role = 'sales'
          group by u.id, u.full_name, u.email, u.phone, u.status
          order by u.full_name
          """,
      nativeQuery = true)
  List<Object[]> salesTeamStats(@Param("today") java.time.LocalDate today, @Param("since") java.time.Instant since);

  /** Enquiries per ISO week (Monday start, India time), newest first. */
  @Query(
      value =
          """
          select to_char(date_trunc('week', created_at at time zone 'Asia/Kolkata'), 'YYYY-MM-DD') as wk,
            count(*) as leads,
            count(*) filter (where source = 'site-visit') as visits,
            avg(extract(epoch from (first_contacted_at - created_at)) / 3600.0)
              filter (where first_contacted_at is not null) as reply_hours,
            count(*) filter (where stage = 'WON') as won
          from enquiries
          where created_at >= :since
          group by wk order by wk desc
          """,
      nativeQuery = true)
  List<Object[]> weeklyLeadNumbers(@Param("since") java.time.Instant since);
}
