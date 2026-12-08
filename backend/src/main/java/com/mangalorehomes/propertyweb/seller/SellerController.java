package com.mangalorehomes.propertyweb.seller;

import com.mangalorehomes.propertyweb.api.PageResponse;
import com.mangalorehomes.propertyweb.catalog.LocalityEntity;
import com.mangalorehomes.propertyweb.catalog.LocalityRepository;
import com.mangalorehomes.propertyweb.catalog.PropertyTypeEntity;
import com.mangalorehomes.propertyweb.catalog.PropertyTypeRepository;
import com.mangalorehomes.propertyweb.properties.ApprovalStatus;
import com.mangalorehomes.propertyweb.properties.PropertyEntity;
import com.mangalorehomes.propertyweb.properties.PropertyImageEntity;
import com.mangalorehomes.propertyweb.properties.PropertyImageRepository;
import com.mangalorehomes.propertyweb.properties.PropertyPurpose;
import com.mangalorehomes.propertyweb.properties.PropertyRepository;
import com.mangalorehomes.propertyweb.security.SecurityUser;
import com.mangalorehomes.propertyweb.security.UserRole;
import com.mangalorehomes.propertyweb.seller.dto.SellerCreatePropertyRequest;
import com.mangalorehomes.propertyweb.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/seller")
@Transactional
public class SellerController {
  private final PropertyRepository properties;
  private final UserRepository users;
  private final PropertyTypeRepository types;
  private final LocalityRepository localities;
  private final PropertyImageRepository images;
  private final java.nio.file.Path uploadsDir;

  /** Files our own upload endpoint creates: /uploads/p_<millis>_<uuid>.<image ext>. */
  private static final java.util.regex.Pattern OWN_UPLOAD =
      java.util.regex.Pattern.compile("^/uploads/p_\\d+_[0-9a-f-]{36}\\.(jpg|png|webp|gif)$");

  public SellerController(
      PropertyRepository properties,
      UserRepository users,
      PropertyTypeRepository types,
      LocalityRepository localities,
      PropertyImageRepository images,
      @org.springframework.beans.factory.annotation.Value("${app.uploads.dir:uploads}") String uploadsDir) {
    this.properties = properties;
    this.users = users;
    this.types = types;
    this.localities = localities;
    this.images = images;
    this.uploadsDir = java.nio.file.Path.of(uploadsDir).toAbsolutePath().normalize();
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @GetMapping("/dashboard/stats")
  @Transactional(readOnly = true)
  public java.util.Map<String, Object> dashboardStats(@AuthenticationPrincipal SecurityUser principal) {
    var myProps = properties.findByUserIdOrderByCreatedAtDesc(principal.id());
    long total = myProps.size();
    long active = myProps.stream().filter(p -> p.approvalStatus == com.mangalorehomes.propertyweb.properties.ApprovalStatus.approved && p.listingStatus == com.mangalorehomes.propertyweb.properties.ListingStatus.active).count();
    long pending = myProps.stream().filter(p -> p.approvalStatus == com.mangalorehomes.propertyweb.properties.ApprovalStatus.pending).count();
    long rejected = myProps.stream().filter(p -> p.approvalStatus == com.mangalorehomes.propertyweb.properties.ApprovalStatus.rejected).count();
    long expired = myProps.stream().filter(p -> p.listingStatus == com.mangalorehomes.propertyweb.properties.ListingStatus.expired).count();
    long views = myProps.stream().mapToLong(p -> p.viewsCount != null ? p.viewsCount : 0).sum();

    var m = new java.util.LinkedHashMap<String, Object>();
    m.put("totalListings", total);
    m.put("activeListings", active);
    m.put("pendingListings", pending);
    m.put("rejectedListings", rejected);
    m.put("expiredListings", expired);
    m.put("viewsThisMonth", views);
    return m;
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @GetMapping("/properties")
  public PageResponse<?> myProperties(
      @AuthenticationPrincipal SecurityUser principal,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "12") int size,
      @RequestParam(required = false) String q) {
    var pageable =
        PageRequest.of(
            Math.max(0, page),
            Math.min(50, Math.max(1, size)),
            Sort.by(Sort.Direction.DESC, "createdAt"));
    var rowPage =
        (q == null || q.isBlank())
            ? properties.findByUserIdOrderByCreatedAtDesc(principal.id(), pageable)
            : properties.searchMine(principal.id(), q.trim().toLowerCase(Locale.ROOT), pageable);
    var content =
        rowPage.getContent().stream()
            .map(
                p ->
                    new java.util.LinkedHashMap<String, Object>() {
                      {
                        put("id", p.id);
                        put("title", p.title);
                        put("slug", p.slug);
                        put("purpose", p.purpose == null ? null : p.purpose.name());
                        put("price", p.price);
                        put("locality", p.locality == null ? null : p.locality.name);
                        put("localitySlug", p.locality == null ? null : p.locality.slug);
                        put("approvalStatus", p.approvalStatus == null ? null : p.approvalStatus.name());
                        put("listingStatus", p.listingStatus == null ? null : p.listingStatus.name());
                        put("rejectionReason", p.rejectionReason);
                        put("isFeatured", p.isFeatured);
                        put("expiresAt", p.expiresAt);
                        put("listingCode", p.listingCode);
                        put("areaSqft", p.areaSqft);
                        put("availableFrom", p.availableFrom);
                        put("isVerified", p.hasVerificationRecord());
                      }
                    })
            .toList();
    return new PageResponse<>(
        content,
        rowPage.getTotalElements(),
        rowPage.getTotalPages(),
        rowPage.getNumber(),
        rowPage.getSize());
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @GetMapping("/properties/{id}")
  public Object myProperty(@AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
    var p = loadEditableProperty(principal, id);
    var imgs = images.findAllByPropertyIdOrderBySortOrderAscIdAsc(p.id).stream().map(i -> i.imageUrl).toList();
    return new java.util.LinkedHashMap<String, Object>() {
      {
        put("id", p.id);
        put("title", p.title);
        put("slug", p.slug);
        put("purpose", p.purpose == null ? null : p.purpose.name());
        put("propertyTypeId", p.propertyType == null ? null : p.propertyType.id);
        put("propertyTypeSlug", p.propertyType == null ? null : p.propertyType.slug);
        put("localityId", p.locality == null ? null : p.locality.id);
        put("localitySlug", p.locality == null ? null : p.locality.slug);
        put("price", p.price);
        put("securityDeposit", p.securityDeposit);
        put("description", p.description);
        put("addressLine", p.addressLine);
        put("city", p.city);
        put("pincode", p.pincode);
        put("bedrooms", p.bedrooms);
        put("bathrooms", p.bathrooms);
        put("areaSqft", p.areaSqft);
        put("parkingCount", p.parkingCount);
        put("furnishingStatus", p.furnishingStatus);
        put("possessionStatus", p.possessionStatus);
        put("extraFields", p.extraFields);
        put("approvalStatus", p.approvalStatus == null ? null : p.approvalStatus.name());
        put("listingStatus", p.listingStatus == null ? null : p.listingStatus.name());
        put("rejectionReason", p.rejectionReason);
        put("imageUrls", imgs);
        put("listingCode", p.listingCode);
        put("availableFrom", p.availableFrom);
        put("videoUrl", p.videoUrl);
        put("floorPlanUrls", p.floorPlanUrls == null ? List.of() : p.floorPlanUrls);
        put("verifiedAt", p.hasVerificationRecord() ? p.verifiedAt : null);
        put("verifiedByName", p.hasVerificationRecord() ? verifierName(p.verifiedBy) : null);
        put("verificationDocs", p.hasVerificationRecord() ? p.checkedVerificationDocs() : List.of());
        put("createdAt", p.createdAt);
        put("updatedAt", p.updatedAt);
      }
    };
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/properties")
  public Object createProperty(
      @AuthenticationPrincipal SecurityUser principal, @Valid @RequestBody SellerCreatePropertyRequest req) {
    if (principal.role() == UserRole.buyer) throw new IllegalArgumentException("Not allowed");

    var user = users.findById(principal.id()).orElseThrow();
    var type = types.findById(req.propertyTypeId()).filter(t -> t.isActive).orElseThrow(() -> new IllegalArgumentException("Invalid property type."));
    var locality = req.localityId() == null ? null : localities.findById(req.localityId()).orElseThrow(() -> new IllegalArgumentException("Invalid locality."));

    var purpose = parsePurposeForPosting(req.purpose());
    var typeSlug = type.slug == null ? "" : type.slug.trim().toLowerCase(Locale.ROOT);
    validateTypeSpecific(purpose, typeSlug, req);

    var p = new PropertyEntity();
    p.user = user;
    p.title = req.title().trim();
    p.slug = uniqueSlug(req.slug(), p.title, null);
    p.purpose = purpose;
    p.propertyType = type;
    p.locality = locality;
    p.price = req.price() == null ? 0L : req.price();
    p.securityDeposit = req.securityDeposit();
    p.description = req.description();
    p.addressLine = req.addressLine();
    p.city = req.city();
    p.pincode = req.pincode();
    p.bedrooms = req.bedrooms();
    p.bathrooms = req.bathrooms();
    p.areaSqft = req.areaSqft();
    p.parkingCount = req.parkingCount();
    p.furnishingStatus = PropertyEntity.normalizeFurnishing(req.furnishingStatus());
    p.possessionStatus = PropertyEntity.normalizePossession(req.possessionStatus());
    p.extraFields = new java.util.LinkedHashMap<>(toMap(req.extraFields()));
    p.availableFrom = parseAvailableFrom(req.availableFrom());
    p.videoUrl = PropertyEntity.normalizeVideoUrl(req.videoUrl());
    p.floorPlanUrls = validateFloorPlans(req.floorPlanUrls(), null);
    p.approvalStatus = ApprovalStatus.pending;
    p.clearVerification();
    p.createdAt = Instant.now();
    p.updatedAt = Instant.now();

    p = properties.saveAndFlush(p);
    var created = new java.util.LinkedHashMap<String, Object>();
    created.put("id", p.id);
    created.put("status", p.approvalStatus.name());
    created.put("listingCode", p.listingCode);
    return created;
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PutMapping("/properties/{id}")
  public Object updateProperty(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id,
      @Valid @RequestBody SellerCreatePropertyRequest req) {
    if (principal.role() == UserRole.buyer) throw new IllegalArgumentException("Not allowed");

    var p = loadEditableProperty(principal, id);

    var type = types.findById(req.propertyTypeId())
        .filter(t -> t.isActive || (p.propertyType != null && t.id.equals(p.propertyType.id)))
        .orElseThrow(() -> new IllegalArgumentException("Invalid property type."));
    var locality = req.localityId() == null ? null : localities.findById(req.localityId()).orElseThrow(() -> new IllegalArgumentException("Invalid locality."));
    var purpose = parsePurposeForPosting(req.purpose());
    var typeSlug = type.slug == null ? "" : type.slug.trim().toLowerCase(Locale.ROOT);

    if (principal.role() != UserRole.admin && p.approvalStatus == ApprovalStatus.approved) {
      if (isMajorListingChange(p, req, type, locality, purpose)) {
        throw new IllegalArgumentException(
            "That change affects price, location, size, or layout and needs admin review. You can still edit description, title, furnishing, and possession for live listings.");
      }
      validateTypeSpecific(purpose, typeSlug, req);
      // Title/description are where spam, phone numbers and bait-and-switch text appear,
      // so changing them on a live listing sends it back to admin review.
      var newVideo = PropertyEntity.normalizeVideoUrl(req.videoUrl());
      var newPlans = validateFloorPlans(req.floorPlanUrls(), p);
      // A new video or floor plan is new content, so it also goes back to review.
      boolean textChanged =
          !java.util.Objects.equals(p.title, req.title().trim())
              || !java.util.Objects.equals(p.description, req.description())
              || !java.util.Objects.equals(p.videoUrl, newVideo)
              || !java.util.Objects.equals(emptyToNull(p.floorPlanUrls), newPlans);
      if (textChanged) {
        p.approvalStatus = ApprovalStatus.pending;
        p.clearVerification();
      }
      p.title = req.title().trim();
      p.description = req.description();
      p.furnishingStatus = PropertyEntity.normalizeFurnishing(req.furnishingStatus());
      p.possessionStatus = PropertyEntity.normalizePossession(req.possessionStatus());
      p.availableFrom = parseAvailableFrom(req.availableFrom());
      p.videoUrl = newVideo;
      p.floorPlanUrls = newPlans;
      p.updatedAt = Instant.now();
      properties.save(p);
      return java.util.Map.of("id", p.id, "approvalStatus", p.approvalStatus.name());
    }

    validateTypeSpecific(purpose, typeSlug, req);

    p.title = req.title().trim();
    p.slug = uniqueSlug(req.slug(), p.title, p.id);
    p.purpose = purpose;
    p.propertyType = type;
    p.locality = locality;
    p.price = req.price() == null ? 0L : req.price();
    p.securityDeposit = req.securityDeposit();
    p.description = req.description();
    p.addressLine = req.addressLine();
    p.city = req.city();
    p.pincode = req.pincode();
    p.bedrooms = req.bedrooms();
    p.bathrooms = req.bathrooms();
    p.areaSqft = req.areaSqft();
    p.parkingCount = req.parkingCount();
    p.furnishingStatus = PropertyEntity.normalizeFurnishing(req.furnishingStatus());
    p.possessionStatus = PropertyEntity.normalizePossession(req.possessionStatus());
    p.extraFields = new java.util.LinkedHashMap<>(toMap(req.extraFields()));
    p.availableFrom = parseAvailableFrom(req.availableFrom());
    p.videoUrl = PropertyEntity.normalizeVideoUrl(req.videoUrl());
    p.floorPlanUrls = validateFloorPlans(req.floorPlanUrls(), p);

    if (principal.role() != UserRole.admin) {
      p.approvalStatus = ApprovalStatus.pending;
      p.rejectionReason = null;
      p.clearVerification();
    }
    p.updatedAt = Instant.now();
    properties.save(p);

    return java.util.Map.of("id", p.id, "approvalStatus", p.approvalStatus.name());
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @DeleteMapping("/properties/{id}")
  public Object deleteProperty(@AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
    var p = loadEditableProperty(principal, id);
    p.softDelete();
    properties.save(p);
    return java.util.Map.of("id", id, "deleted", true);
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/properties/{id}/resubmit")
  public Object resubmit(@AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
    var p = loadEditableProperty(principal, id);
    if (p.approvalStatus != ApprovalStatus.rejected) {
      throw new IllegalArgumentException("Only rejected listings can be resubmitted.");
    }
    p.approvalStatus = ApprovalStatus.pending;
    p.rejectionReason = null;
    p.clearVerification();
    p.updatedAt = Instant.now();
    properties.save(p);
    return java.util.Map.of("id", p.id, "approvalStatus", p.approvalStatus.name());
  }

  public record AddImagesRequest(List<@NotBlank String> urls) {}

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/properties/{id}/images")
  public Object addImages(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id,
      @Valid @RequestBody AddImagesRequest req) {
    var p = loadEditableProperty(principal, id);
    if (req.urls() == null || req.urls().isEmpty()) throw new IllegalArgumentException("No urls provided.");

    int baseSort = (int) images.countByPropertyId(p.id);
    int i = 0;
    boolean isAdmin = principal.role() == UserRole.admin;
    for (var raw : req.urls()) {
      var url = raw == null ? "" : raw.trim();
      if (url.isBlank()) continue;
      // Sellers may only attach files they just uploaded through /api/seller/uploads, and
      // only files no other listing uses. This stops claiming (then deleting) someone
      // else's photo and stops hot-linking arbitrary URLs. Admins may also use https URLs.
      boolean ownUpload = OWN_UPLOAD.matcher(url).matches();
      boolean adminExternal = isAdmin && url.startsWith("https://");
      if (!ownUpload && !adminExternal) throw new IllegalArgumentException("Invalid image URL.");
      if (ownUpload && images.countByImageUrl(url) > 0) {
        throw new IllegalArgumentException("That image is already used by another listing.");
      }
      var img = new PropertyImageEntity();
      img.property = p;
      img.imageUrl = url;
      img.altText = null;
      img.sortOrder = baseSort + i;
      img.createdAt = Instant.now();
      images.save(img);
      i += 1;
    }
    if (!isAdmin && i > 0 && p.approvalStatus == ApprovalStatus.approved) {
      // New photos on a live listing need a fresh admin check.
      p.approvalStatus = ApprovalStatus.pending;
      p.clearVerification();
      p.updatedAt = Instant.now();
      properties.save(p);
    }
    var imgs = images.findAllByPropertyIdOrderBySortOrderAscIdAsc(p.id).stream().map(x -> x.imageUrl).toList();
    return java.util.Map.of("id", p.id, "imageUrls", imgs, "approvalStatus", p.approvalStatus.name());
  }

  // ── Delete single image ───────────────────────────────────────────

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @DeleteMapping("/properties/{id}/images/{imageId}")
  public Object deleteImage(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id,
      @PathVariable Long imageId) {
    var p = loadEditableProperty(principal, id);
    var img = images.findById(imageId).orElseThrow(() -> new IllegalArgumentException("Image not found"));
    if (!img.property.id.equals(p.id)) throw new IllegalArgumentException("Image does not belong to this property.");
    images.delete(img);
    images.flush();
    // Remove the file only if it is one of our uploads, stays inside the uploads folder,
    // and no other listing still points at it.
    try {
      var url = img.imageUrl;
      if (url != null && OWN_UPLOAD.matcher(url).matches() && images.countByImageUrl(url) == 0) {
        var target = uploadsDir.resolve(url.substring("/uploads/".length())).normalize();
        if (target.startsWith(uploadsDir)) java.nio.file.Files.deleteIfExists(target);
      }
    } catch (Exception ignored) {}
    return java.util.Map.of("message", "Image deleted");
  }

  // ── Reorder images ────────────────────────────────────────────────

  public record ReorderImagesRequest(List<Long> imageIds) {}

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PutMapping("/properties/{id}/images/reorder")
  public Object reorderImages(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id,
      @Valid @RequestBody ReorderImagesRequest req) {
    var p = loadEditableProperty(principal, id);
    if (req.imageIds() == null || req.imageIds().isEmpty()) {
      throw new IllegalArgumentException("imageIds required.");
    }
    var allImgs = images.findAllByPropertyIdOrderBySortOrderAscIdAsc(p.id);
    var idToImg = new java.util.HashMap<Long, PropertyImageEntity>();
    for (var img : allImgs) idToImg.put(img.id, img);

    int order = 0;
    for (Long imgId : req.imageIds()) {
      var img = idToImg.get(imgId);
      if (img != null) {
        img.sortOrder = order++;
        images.save(img);
      }
    }
    return java.util.Map.of("message", "Order saved");
  }

  // ── Renew expired listing ─────────────────────────────────────────

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/properties/{id}/renew")
  public Object renewListing(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id) {
    var p = loadEditableProperty(principal, id);
    if (p.listingStatus != com.mangalorehomes.propertyweb.properties.ListingStatus.expired) {
      throw new IllegalArgumentException("Only expired listings can be renewed.");
    }
    p.listingStatus = com.mangalorehomes.propertyweb.properties.ListingStatus.active;
    p.approvalStatus = com.mangalorehomes.propertyweb.properties.ApprovalStatus.pending;
    p.expiresAt = null;
    p.updatedAt = Instant.now();
    properties.save(p);
    return java.util.Map.of("message", "Listing submitted for re-approval");
  }

  // ── "Still available": keep a live listing up for 90 more days ────

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/properties/{id}/still-available")
  public Object confirmStillAvailable(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id) {
    var p = loadEditableProperty(principal, id);
    if (p.approvalStatus != com.mangalorehomes.propertyweb.properties.ApprovalStatus.approved
        || p.listingStatus != com.mangalorehomes.propertyweb.properties.ListingStatus.active) {
      throw new IllegalArgumentException("Only live listings can be extended. Renew an expired listing instead.");
    }
    var now = Instant.now();
    if (p.expiresAt != null && p.expiresAt.isAfter(now.plus(java.time.Duration.ofDays(14)))) {
      throw new IllegalArgumentException("This listing is live for more than 14 days still. You can extend it closer to the date.");
    }
    var base = p.expiresAt == null || p.expiresAt.isBefore(now) ? now : p.expiresAt;
    p.expiresAt = base.plus(java.time.Duration.ofDays(90));
    p.expiryRemindedAt = null;
    p.updatedAt = now;
    properties.save(p);
    return java.util.Map.of("id", p.id, "expiresAt", p.expiresAt);
  }

  // ── Seller listing status toggle (mark as sold/inactive) ──────────

  public record StatusRequest(@NotBlank String status) {}

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/properties/{id}/status")
  public Object updateStatus(
      @AuthenticationPrincipal SecurityUser principal,
      @PathVariable Long id,
      @Valid @RequestBody StatusRequest req) {
    var p = loadEditableProperty(principal, id);
    if (p.approvalStatus != com.mangalorehomes.propertyweb.properties.ApprovalStatus.approved) {
      throw new IllegalArgumentException("Can only change status on approved listings.");
    }
    if (p.listingStatus == com.mangalorehomes.propertyweb.properties.ListingStatus.expired) {
      throw new IllegalArgumentException("This listing has expired. Use Renew to submit it for re-approval.");
    }
    var status = req.status().trim().toLowerCase(java.util.Locale.ROOT);
    if (!status.equals("active") && !status.equals("inactive") && !status.equals("sold") && !status.equals("rented")) {
      throw new IllegalArgumentException("Status must be active, inactive, sold, or rented.");
    }
    p.listingStatus = com.mangalorehomes.propertyweb.properties.ListingStatus.valueOf(status);
    p.updatedAt = Instant.now();
    properties.save(p);
    return java.util.Map.of("id", p.id, "listingStatus", p.listingStatus.name());
  }

  // ── Price check: where this listing sits against comparable live listings ──

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @GetMapping("/properties/{id}/price-insight")
  @Transactional(readOnly = true)
  public Map<String, Object> priceInsight(
      @AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
    var p = loadEditableProperty(principal, id);
    Long typeId = p.propertyType == null ? null : p.propertyType.id;
    Long localityId = p.locality == null ? null : p.locality.id;
    String purpose = p.purpose == null ? "sell" : p.purpose.name();

    String scope = "locality";
    Object[] stats = null;
    if (localityId != null && typeId != null) {
      stats = firstRow(properties.pricePerSqftStats(purpose, typeId, localityId, p.id));
    }
    if (stats == null || count(stats) < 3) {
      scope = "city";
      stats = typeId == null ? null : firstRow(properties.pricePerSqftStats(purpose, typeId, null, p.id));
    }
    long n = stats == null ? 0 : count(stats);
    Double yourPerSqft =
        p.areaSqft != null && p.areaSqft > 0 && p.price != null && p.price > 0
            ? round((double) p.price / p.areaSqft)
            : null;

    var m = new java.util.LinkedHashMap<String, Object>();
    m.put("propertyId", p.id);
    m.put("purpose", purpose);
    m.put("scope", scope);
    m.put("comparableCount", n);
    m.put("yourPerSqft", yourPerSqft);
    m.put("yourPrice", p.price);
    m.put("areaSqft", p.areaSqft);
    if (n < 3) {
      m.put("medianPerSqft", null);
      m.put("lowPerSqft", null);
      m.put("highPerSqft", null);
      m.put("suggestedLow", null);
      m.put("suggestedHigh", null);
      m.put("verdict", "not_enough_data");
      return m;
    }
    double low = ((Number) stats[1]).doubleValue();
    double median = ((Number) stats[2]).doubleValue();
    double high = ((Number) stats[3]).doubleValue();
    m.put("medianPerSqft", round(median));
    m.put("lowPerSqft", round(low));
    m.put("highPerSqft", round(high));
    if (yourPerSqft == null) {
      m.put("suggestedLow", null);
      m.put("suggestedHigh", null);
      m.put("verdict", "not_enough_data");
      return m;
    }
    m.put("suggestedLow", Math.round(low * p.areaSqft));
    m.put("suggestedHigh", Math.round(high * p.areaSqft));
    String verdict = yourPerSqft < round(low) ? "below" : yourPerSqft > round(high) ? "above" : "in_range";
    m.put("verdict", verdict);
    return m;
  }

  private static Object[] firstRow(List<Object[]> rows) {
    return rows == null || rows.isEmpty() ? null : rows.get(0);
  }

  private static long count(Object[] row) {
    return row[0] == null ? 0 : ((Number) row[0]).longValue();
  }

  private static double round(double v) {
    return Math.round(v * 100.0) / 100.0;
  }

  private String verifierName(Long userId) {
    if (userId == null) return null;
    return users.findById(userId).map(u -> u.fullName).orElse(null);
  }

  private static java.time.LocalDate parseAvailableFrom(String raw) {
    if (raw == null || raw.isBlank()) return null;
    try {
      return java.time.LocalDate.parse(raw.trim());
    } catch (java.time.format.DateTimeParseException e) {
      throw new IllegalArgumentException("Available from must be a date like 2026-12-31.");
    }
  }

  private static List<String> emptyToNull(List<String> l) {
    return l == null || l.isEmpty() ? null : l;
  }

  /**
   * Floor plans: at most 6, each one of our own uploads, not used as a photo elsewhere.
   * Paths this listing already had are kept as-is. Empty list gives null.
   */
  private List<String> validateFloorPlans(List<String> raw, PropertyEntity current) {
    if (raw == null) return null;
    var out = new java.util.ArrayList<String>();
    var existing = current == null || current.floorPlanUrls == null ? List.<String>of() : current.floorPlanUrls;
    for (var r : raw) {
      var url = r == null ? "" : r.trim();
      if (url.isBlank()) continue;
      if (!OWN_UPLOAD.matcher(url).matches()) {
        throw new IllegalArgumentException("Floor plans must be images uploaded through the listing form.");
      }
      if (!existing.contains(url) && images.countByImageUrl(url) > 0) {
        throw new IllegalArgumentException("That floor plan image is already used as a listing photo.");
      }
      if (!out.contains(url)) out.add(url);
    }
    if (out.size() > 6) throw new IllegalArgumentException("You can add up to 6 floor plans.");
    return out.isEmpty() ? null : out;
  }

  private PropertyEntity loadEditableProperty(SecurityUser principal, Long id) {
    if (principal.role() == UserRole.admin) {
      return properties.findById(id).orElseThrow(() -> new IllegalArgumentException("Not found"));
    }
    return properties
        .findByIdAndUserId(id, principal.id())
        .orElseThrow(() -> new IllegalArgumentException("Not found"));
  }

  private static PropertyPurpose parsePurposeForPosting(String raw) {
    var reqPurposeRaw = raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
    PropertyPurpose purpose;
    try {
      purpose = PropertyPurpose.valueOf(reqPurposeRaw);
    } catch (Exception e) {
      throw new IllegalArgumentException("Invalid purpose. Use sell/rent.");
    }
    if (purpose == PropertyPurpose.buy) {
      throw new IllegalArgumentException("Invalid purpose for posting. Use sell/rent.");
    }
    return purpose;
  }

  private static void validateTypeSpecific(
      PropertyPurpose purpose, String typeSlug, SellerCreatePropertyRequest req) {
    if (purpose == PropertyPurpose.rent
        && ("land".equals(typeSlug) || "agricultural-land".equals(typeSlug))) {
      throw new IllegalArgumentException("Rent is only allowed for Residential or Commercial.");
    }

    if (req.price() == null || req.price() <= 0) throw new IllegalArgumentException("Price is required.");

    Map<String, Object> extras = toMap(req.extraFields());

    if ("residential".equals(typeSlug)) {
      if (req.bedrooms() == null || req.bedrooms() <= 0) throw new IllegalArgumentException("Bedrooms required.");
      if (req.bathrooms() == null || req.bathrooms() <= 0) throw new IllegalArgumentException("Bathrooms required.");
      if (req.areaSqft() == null || req.areaSqft() <= 0) throw new IllegalArgumentException("Built-up area (sqft) required for residential.");
    } else if ("commercial".equals(typeSlug)) {
      if (req.areaSqft() == null || req.areaSqft() <= 0) throw new IllegalArgumentException("Built-up area (sqft) required.");
      if (req.parkingCount() == null || req.parkingCount() <= 0) throw new IllegalArgumentException("Parking required.");
    } else if ("land".equals(typeSlug)) {
      if (req.areaSqft() == null || req.areaSqft() <= 0) throw new IllegalArgumentException("Plot size (sqft) required.");
      requireExtra(extras, "roadAccess", "Road access is required.");
      requireExtra(extras, "surveyNo", "Survey no. is required.");
    } else if ("agricultural-land".equals(typeSlug)) {
      if (req.areaSqft() == null || req.areaSqft() <= 0) throw new IllegalArgumentException("Land size (sqft) required.");
      requireExtra(extras, "waterSource", "Water source is required.");
      requireExtra(extras, "soilType", "Soil type is required.");
    }
  }

  private static void requireExtra(Map<String, Object> extras, String key, String message) {
    var v = extras.get(key);
    if (v == null) throw new IllegalArgumentException(message);
    if (v instanceof String s) {
      if (s.trim().isBlank()) throw new IllegalArgumentException(message);
      return;
    }
    // Accept non-string types as long as they're non-null
  }

  @SuppressWarnings("unchecked")
  private static Map<String, Object> toMap(Object extraFields) {
    if (extraFields instanceof Map<?, ?> m) {
      return (Map<String, Object>) m;
    }
    return java.util.Map.of();
  }

  private String uniqueSlug(String requested, String title, Long currentId) {
    String base =
        (requested == null || requested.trim().isBlank())
            ? slugify(title)
            : slugify(requested.trim());
    if (base.isBlank()) base = "property";
    String slug = base;
    int i = 2;
    while (true) {
      var existingId = properties.findAnyIdBySlug(slug).orElse(null);
      if (existingId == null) return slug;
      if (currentId != null && Objects.equals(existingId, currentId)) return slug;
      slug = base + "-" + i;
      i += 1;
    }
  }

  private static String slugify(String v) {
    var s = v == null ? "" : v.toLowerCase(Locale.ROOT).trim();
    s = s.replaceAll("[^a-z0-9]+", "-");
    s = s.replaceAll("(^-+|-+$)", "");
    return s;
  }

  private static boolean isMajorListingChange(
      PropertyEntity p,
      SellerCreatePropertyRequest req,
      PropertyTypeEntity type,
      LocalityEntity locality,
      PropertyPurpose purpose) {
    if (!Objects.equals(p.propertyType.id, type.id)) return true;
    Long locId = p.locality == null ? null : p.locality.id;
    Long reqLoc = locality == null ? null : locality.id;
    if (!Objects.equals(locId, reqLoc)) return true;
    if (p.purpose != purpose) return true;
    long reqPrice = req.price() == null ? 0L : req.price();
    if (!Objects.equals(p.price, reqPrice)) return true;
    if (!Objects.equals(p.securityDeposit, req.securityDeposit())) return true;
    if (!Objects.equals(p.bedrooms, req.bedrooms())) return true;
    if (!Objects.equals(p.bathrooms, req.bathrooms())) return true;
    if (!Objects.equals(p.areaSqft, req.areaSqft())) return true;
    if (!Objects.equals(p.parkingCount, req.parkingCount())) return true;
    if (!Objects.equals(trimOrNull(p.addressLine), trimOrNull(req.addressLine()))) return true;
    if (!Objects.equals(trimOrNull(p.city), trimOrNull(req.city()))) return true;
    if (!Objects.equals(trimOrNull(p.pincode), trimOrNull(req.pincode()))) return true;
    return !extraFieldsDeepEquals(p.extraFields, req.extraFields());
  }

  private static String trimOrNull(String s) {
    if (s == null) return null;
    var t = s.trim();
    return t.isEmpty() ? null : t;
  }

  @SuppressWarnings("unchecked")
  private static boolean extraFieldsDeepEquals(Object a, Object b) {
    Map<String, Object> ma = toMap(a);
    Map<String, Object> mb = toMap(b);
    return ma.equals(mb);
  }
}

