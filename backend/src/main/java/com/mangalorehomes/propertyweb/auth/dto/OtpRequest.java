package com.mangalorehomes.propertyweb.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OtpRequest(@NotBlank(message = "Enter your mobile number.") @Size(max = 20) String phone) {}
