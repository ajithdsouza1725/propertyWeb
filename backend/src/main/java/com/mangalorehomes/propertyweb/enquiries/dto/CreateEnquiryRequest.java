package com.mangalorehomes.propertyweb.enquiries.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateEnquiryRequest(
    Long propertyId,
    String propertySlug,
    @NotBlank @Size(max = 100) String name,
    @Email @Size(max = 160) String email,
    @NotBlank @Pattern(regexp = "^[+]?[0-9 ()-]{7,20}$", message = "Enter a valid phone number.") String phone,
    @Size(max = 2000) String message,
    @Size(max = 40) String source,
    // Honeypot: hidden in the form, so only bots fill it.
    String website,
    // Optional site-visit request: yyyy-MM-dd and morning/afternoon/evening.
    @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$") String visitDate,
    @Pattern(regexp = "^(morning|afternoon|evening)$") String visitSlot) {}

