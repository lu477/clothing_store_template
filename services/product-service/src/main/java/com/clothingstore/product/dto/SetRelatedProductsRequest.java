package com.clothingstore.product.dto;

import java.util.List;
import java.util.UUID;

public record SetRelatedProductsRequest(
        List<UUID> relatedProductIds
) {}
