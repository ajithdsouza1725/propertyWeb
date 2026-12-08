package com.mangalorehomes.propertyweb.publicapi.dto;

public record PropertySummary(
    Long id,
    String title,
    String slug,
    String purpose,
    String propertyType,
    String propertyTypeSlug,
    String locality,
    String localitySlug,
    Long price,
    Integer bedrooms,
    Integer bathrooms,
    Integer areaSqft,
    boolean isFeatured,
    /** True only when an admin has a verification record on the listing. */
    boolean isVerified,
    boolean localityFeatured,
    String thumbUrl,
    /** Role of whoever posted it: owner, agent or admin. */
    String postedBy,
    java.time.Instant createdAt,
    String possessionStatus,
    /** Listed in the last 7 days. */
    boolean isNew,
    /** Public reference, e.g. RR-2026-0042. */
    String listingCode,
    /** Rent listings: date the home is free to move in (yyyy-MM-dd). */
    java.time.LocalDate availableFrom) {}
