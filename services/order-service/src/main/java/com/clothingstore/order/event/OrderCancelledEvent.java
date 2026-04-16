package com.clothingstore.order.event;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Published to the "order.cancelled" Kafka topic when an order is cancelled.
 *
 * Consumers:
 *   - notification-service: sends cancellation email
 *   - (future) inventory-service: release reserved stock
 */
public record OrderCancelledEvent(
        UUID orderId,
        String customerEmail,
        OffsetDateTime cancelledAt
) {}
