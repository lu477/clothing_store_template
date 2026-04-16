package com.clothingstore.product.dto;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Represents one size/colour combination of a product.
 * priceOverride is null when the variant uses the parent product's basePrice.
 */
public record ProductVariantResponse(
        UUID id,
        String sku,
        String size,
        String color,
        int stockQuantity,
        BigDecimal priceOverride
) {}
