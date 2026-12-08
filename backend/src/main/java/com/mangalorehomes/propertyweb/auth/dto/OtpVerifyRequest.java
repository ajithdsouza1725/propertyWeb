package com.mangalorehomes.propertyweb.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** fullName is only needed the first time, when no account has this phone yet. */
public record OtpVerifyRequest(
    @NotBlank(message = "Enter your mobile number.") @Size(max = 20) String phone,
    @NotBlank(message = "Enter the 6-digit code.") @Size(max = 10) String code,
    @Size(max = 120) String fullName) {}
