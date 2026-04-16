package com.clothingstore.order.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderItemResponse(
        UUID id,
        UUID productId,
        UUID variantId,
        String productName,
        String sku,
        String size,
        String color,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal lineTotal   // quantity * unitPrice — computed on read
) {}
