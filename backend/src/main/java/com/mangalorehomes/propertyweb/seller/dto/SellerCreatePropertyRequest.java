package com.mangalorehomes.propertyweb.seller.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;

public record SellerCreatePropertyRequest(
    @NotBlank @Size(max = 150) String title,
    @Size(max = 160) String slug,
    @NotBlank String purpose,
    @NotNull Long propertyTypeId,
    Long localityId,
    Long price,
    Long securityDeposit,
    @Size(max = 5000) String description,
    @Size(max = 300) String addressLine,
    String city,
    String pincode,
    Integer bedrooms,
    Integer bathrooms,
    Integer areaSqft,
    Integer parkingCount,
    String furnishingStatus,
    String possessionStatus,
    Object extraFields,
    /** yyyy-MM-dd, rent listings; null clears. */
    String availableFrom,
    /** https YouTube or Vimeo link; null clears. */
    @Size(max = 500) String videoUrl,
    /** Up to 6 paths from POST /api/seller/uploads; null clears. */
    java.util.List<String> floorPlanUrls) {}

