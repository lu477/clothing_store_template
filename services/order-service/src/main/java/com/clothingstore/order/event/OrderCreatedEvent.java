package com.clothingstore.order.event;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Published to the "order.created" Kafka topic when a new order is placed.
 *
 * Consumers:
 *   - notification-service: sends confirmation email to customerEmail
 *   - (future) inventory-service: reserve stock
 */
public record OrderCreatedEvent(
        UUID orderId,
        String customerEmail,
        BigDecimal totalAmount,
        String shippingAddress,
        List<OrderItemEvent> items,
        OffsetDateTime createdAt
) {}
