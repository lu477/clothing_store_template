package com.clothingstore.product.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public record CreateVariantRequest(
        @NotBlank(message = "SKU is required")
        String sku,

        String size,
        String color,

        @Min(value = 0, message = "Stock quantity cannot be negative")
        int stockQuantity,

        BigDecimal priceOverride
) {}
