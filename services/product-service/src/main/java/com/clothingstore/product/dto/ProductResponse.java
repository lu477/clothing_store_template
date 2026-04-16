package com.clothingstore.product.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * What clients receive when they ask for a product.
 * Java records are immutable value objects — perfect for DTOs.
 */
public record ProductResponse(
        UUID id,
        String name,
        String description,
        BigDecimal basePrice,
        UUID categoryId,
        String categoryName,
        boolean isActive,
        List<ProductVariantResponse> variants,
        List<ProductImageResponse> images,
        List<RelatedProductResponse> relatedProducts,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {}
