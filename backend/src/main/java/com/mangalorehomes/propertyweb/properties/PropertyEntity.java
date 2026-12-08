package com.mangalorehomes.propertyweb.properties;

import com.mangalorehomes.propertyweb.catalog.LocalityEntity;
import com.mangalorehomes.propertyweb.catalog.PropertyTypeEntity;
import com.mangalorehomes.propertyweb.users.UserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.SQLRestriction;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "properties")
// Soft delete: removed listings vanish from every query but keep their enquiries and history.
@SQLRestriction("deleted_at is null")
public class PropertyEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id")
  public UserEntity user;

  @Column(nullable = false)
  public String title;

  @Column(nullable = false, unique = true)
  public String slug;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  public PropertyPurpose purpose;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "property_type_id")
  public PropertyTypeEntity propertyType;

  public String description;

  @Column(nullable = false)
  public Long price;

  @Column(name = "security_deposit")
  public Long securityDeposit;

  @Column(name = "address_line")
  public String addressLine;

  public String city;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "locality_id")
  public LocalityEntity locality;

  public String pincode;

  public Double latitude;
  public Double longitude;

  public Integer bedrooms;
  public Integer bathrooms;
  public Integer balconies;

  @Column(name = "area_sqft")
  public Integer areaSqft;

  @Column(name = "carpet_area_sqft")
  public Integer carpetAreaSqft;

  @Column(name = "furnishing_status")
  public String furnishingStatus;

  @Column(name = "parking_count")
  public Integer parkingCount;

  @Column(name = "property_age")
  public Integer propertyAge;

  @Column(name = "floor_number")
  public Integer floorNumber;

  @Column(name = "total_floors")
  public Integer totalFloors;

  public String facing;

  @Column(name = "possession_status")
  public String possessionStatus;

  @Column(name = "ownership_type")
  public String ownershipType;

  // Field type is Map (not Object) so Hibernate picks the Jackson-backed JSON
  // JavaType rather than falling through to AbstractJsonFormatMapper's String-cast
  // branch (which crashes with LinkedHashMap-to-String ClassCastException on save).
  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "extra_fields", nullable = false)
  public Map<String, Object> extraFields = new LinkedHashMap<>();

  @Column(name = "is_featured", nullable = false)
  public boolean isFeatured = false;

  @Column(name = "is_verified", nullable = false)
  public boolean isVerified = false;

  @Enumerated(EnumType.STRING)
  @Column(name = "approval_status", nullable = false)
  public ApprovalStatus approvalStatus = ApprovalStatus.pending;

  @Column(name = "rejection_reason")
  public String rejectionReason;

  @Enumerated(EnumType.STRING)
  @Column(name = "listing_status", nullable = false)
  public ListingStatus listingStatus = ListingStatus.active;

  @Column(name = "views_count", nullable = false)
  public Long viewsCount = 0L;

  @Column(name = "expires_at")
  public Instant expiresAt;

  @Column(name = "created_at", nullable = false)
  public Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  public Instant updatedAt = Instant.now();

  @Column(name = "deleted_at")
  public Instant deletedAt;

  @Column(name = "expiry_reminded_at")
  public Instant expiryRemindedAt;

  /** Last price that people who saved this listing were alerted about (price-drop alerts). */
  @Column(name = "alerted_price")
  public Long alertedPrice;

  /** Featured placement ends at this time; null means no end date. */
  @Column(name = "featured_until")
  public Instant featuredUntil;

  /** Public reference like RR-2026-0042. Assigned by the database default on insert (V19). */
  @org.hibernate.annotations.Generated(event = org.hibernate.generator.EventType.INSERT)
  @Column(name = "listing_code", insertable = false, updatable = false)
  public String listingCode;

  /** When an admin last marked the listing verified (null = not verified). */
  @Column(name = "verified_at")
  public Instant verifiedAt;

  /** Admin user id that verified it. Scalar on purpose (no lazy association). */
  @Column(name = "verified_by")
  public Long verifiedBy;

  /** Document checklist: doc key to checked. Keys in {@link #VERIFICATION_DOC_KEYS}. */
  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "verification_docs")
  public Map<String, Object> verificationDocs;

  /** Internal admin notes; never exposed publicly. */
  @Column(name = "verification_notes")
  public String verificationNotes;

  @Column(name = "available_from")
  public java.time.LocalDate availableFrom;

  @Column(name = "video_url")
  public String videoUrl;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "floor_plan_urls")
  public java.util.List<String> floorPlanUrls;

  public static final java.util.List<String> VERIFICATION_DOC_KEYS =
      java.util.List.of(
          "title_deed",
          "khata",
          "encumbrance_certificate",
          "tax_receipts",
          "building_approval",
          "site_visit_done");

  /** Verified badge is shown only while both the flag and the stamp are set. */
  public boolean hasVerificationRecord() {
    return isVerified && verifiedAt != null;
  }

  /** Content changed by the seller: drop the verified flag and stamp, keep the doc checklist. */
  public void clearVerification() {
    this.isVerified = false;
    this.verifiedAt = null;
    this.verifiedBy = null;
  }

  /** Only the checked doc keys, in canonical order. */
  public java.util.List<String> checkedVerificationDocs() {
    if (verificationDocs == null) return java.util.List.of();
    return VERIFICATION_DOC_KEYS.stream()
        .filter(k -> Boolean.TRUE.equals(verificationDocs.get(k)))
        .toList();
  }

  /**
   * Accepts only https YouTube / Vimeo links and returns them trimmed; null/blank gives null.
   * Throws IllegalArgumentException (400) for anything else.
   */
  public static String normalizeVideoUrl(String v) {
    if (v == null || v.isBlank()) return null;
    var t = v.trim();
    if (t.length() > 500) throw new IllegalArgumentException("Video link is too long.");
    java.net.URI uri;
    try {
      uri = new java.net.URI(t);
    } catch (java.net.URISyntaxException e) {
      throw new IllegalArgumentException("Video link must be a valid https YouTube or Vimeo URL.");
    }
    var host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(java.util.Locale.ROOT);
    if (host.startsWith("www.")) host = host.substring(4);
    if (host.startsWith("m.")) host = host.substring(2);
    boolean allowedHost =
        host.equals("youtube.com")
            || host.equals("youtu.be")
            || host.equals("youtube-nocookie.com")
            || host.equals("vimeo.com")
            || host.equals("player.vimeo.com");
    if (!"https".equalsIgnoreCase(uri.getScheme()) || !allowedHost) {
      throw new IllegalArgumentException("Video link must be an https YouTube or Vimeo URL.");
    }
    if (videoEmbedId(t) == null) {
      throw new IllegalArgumentException("Could not find the video in that YouTube or Vimeo link.");
    }
    return t;
  }

  private static final java.util.regex.Pattern YT_ID =
      java.util.regex.Pattern.compile(
          "^https://(?:www\\.|m\\.)?(?:youtube\\.com/(?:watch\\?(?:.*&)?v=|shorts/|embed/|live/|v/)|youtu\\.be/|youtube-nocookie\\.com/embed/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$",
          java.util.regex.Pattern.CASE_INSENSITIVE);
  private static final java.util.regex.Pattern VIMEO_ID =
      java.util.regex.Pattern.compile(
          "^https://(?:www\\.)?(?:player\\.)?vimeo\\.com/(?:video/|channels/[^/]+/|groups/[^/]+/videos/)?(\\d{6,12})(?:[?&#/].*)?$",
          java.util.regex.Pattern.CASE_INSENSITIVE);

  /** "youtube:<id>" or "vimeo:<id>", or null when the link is not recognised. */
  public static String videoEmbedId(String url) {
    if (url == null) return null;
    var yt = YT_ID.matcher(url.trim());
    if (yt.matches()) return "youtube:" + yt.group(1);
    var vm = VIMEO_ID.matcher(url.trim());
    if (vm.matches()) return "vimeo:" + vm.group(1);
    return null;
  }

  /** Remove from the site without losing enquiries, views or history. */
  public void softDelete() {
    this.deletedAt = Instant.now();
    this.listingStatus = ListingStatus.inactive;
    this.isFeatured = false;
    this.updatedAt = Instant.now();
  }

  /** Maps form labels ("Semi-furnished", "Fully furnished") to the stored values. */
  public static String normalizeFurnishing(String v) {
    if (v == null || v.isBlank()) return null;
    var t = v.trim().toLowerCase(java.util.Locale.ROOT);
    if (t.contains("semi")) return "semi-furnished";
    if (t.contains("unfurnish")) return "unfurnished";
    if (t.contains("furnish")) return "furnished";
    throw new IllegalArgumentException("Furnishing must be furnished, semi-furnished or unfurnished.");
  }

  /** Maps form labels ("Ready to move", "Under construction") to the stored values. */
  public static String normalizePossession(String v) {
    if (v == null || v.isBlank()) return null;
    var t = v.trim().toLowerCase(java.util.Locale.ROOT);
    if (t.startsWith("ready")) return "ready";
    if (t.contains("under") || t.contains("construction") || t.contains("month")) return "under-construction";
    throw new IllegalArgumentException("Possession must be ready or under construction.");
  }
}
