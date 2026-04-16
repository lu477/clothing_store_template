package com.clothingstore.order.event;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Snapshot of one line item embedded inside an order event.
 * Consumers (e.g. notification-service) don't need to call product-service
 * to know what was ordered — everything they need is in the event.
 */
public record OrderItemEvent(
        UUID variantId,
        String productName,
        String sku,
        String size,
        String color,
        int quantity,
        BigDecimal unitPrice
) {}
