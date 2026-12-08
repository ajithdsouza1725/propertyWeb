package com.mangalorehomes.propertyweb.support.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PublicContactRequest(
    @NotBlank @Size(max = 100) String name,
    @Email @Size(max = 160) String email,
    @Size(max = 20) String phone,
    @NotBlank @Size(max = 3000) String message,
    // Honeypot: hidden in the form, so only bots fill it.
    String website) {}
