package com.example.shop;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(
        @NotBlank @Size(min = 8, max = 64)
        @Pattern(regexp = "^[A-Za-z0-9-]{8,64}$", message = "Invalid checkout reference")
        String idempotencyKey,
        @Size(max = 32) String promoCode,
        @NotBlank @Size(max = 80) String fullName,
        @NotBlank @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit mobile number")
        String phone,
        @NotBlank @Size(max = 120) String line1,
        @Size(max = 120) String line2,
        @NotBlank @Size(max = 60) String city,
        @NotBlank @Size(max = 60) String state,
        @NotBlank @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Enter a 6-digit PIN code")
        String pincode
) {}
