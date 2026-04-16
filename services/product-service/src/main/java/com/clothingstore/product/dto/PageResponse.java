package com.clothingstore.product.dto;

import java.util.List;

/**
 * Generic paginated response — works for products, categories, etc.
 */
public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {}
