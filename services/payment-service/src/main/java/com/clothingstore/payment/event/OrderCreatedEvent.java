package com.clothingstore.payment.event;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Mirror of the event published by order-service to the "order.created" topic.
 * Must stay in sync with order-service's OrderCreatedEvent structure.
 */
public record OrderCreatedEvent(
        UUID orderId,
        String customerEmail,
        BigDecimal totalAmount,
        String shippingAddress,
        List<OrderItemEvent> items,
        OffsetDateTime createdAt
) {}
