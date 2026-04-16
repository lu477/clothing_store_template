package com.clothingstore.product.dto;

import java.math.BigDecimal;
import java.util.UUID;

/** Lightweight product summary used in the related-products list. */
public record RelatedProductResponse(
        UUID id,
        String name,
        BigDecimal basePrice,
        String primaryImageUrl
) {}
