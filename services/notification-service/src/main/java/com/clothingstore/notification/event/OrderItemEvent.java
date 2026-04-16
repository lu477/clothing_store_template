package com.clothingstore.notification.event;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderItemEvent(
        UUID variantId,
        String productName,
        String sku,
        String size,
        String color,
        int quantity,
        BigDecimal unitPrice
) {}
