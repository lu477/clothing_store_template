package com.clothingstore.product.dto;

import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * All fields are optional — only non-null fields are applied (PATCH semantics).
 */
public record UpdateProductRequest(
        String name,
        String description,

        @DecimalMin(value = "0.01", message = "Price must be greater than zero")
        BigDecimal basePrice,

        UUID categoryId,
        Boolean isActive
) {}
