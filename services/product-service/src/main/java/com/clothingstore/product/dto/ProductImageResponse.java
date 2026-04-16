package com.clothingstore.product.dto;

import java.util.UUID;

public record ProductImageResponse(
        UUID id,
        String url,
        String altText,
        boolean isPrimary,
        int sortOrder
) {}
