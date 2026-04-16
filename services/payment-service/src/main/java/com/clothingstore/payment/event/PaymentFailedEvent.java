package com.clothingstore.payment.event;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Published to "payment.failed" when PayPal capture fails or is rejected.
 *
 * Consumers:
 *   - order-service: update order status to PAYMENT_FAILED
 *   - notification-service: notify customer of failure
 */
public record PaymentFailedEvent(
        UUID paymentId,
        UUID orderId,
        String customerEmail,
        String reason,
        OffsetDateTime failedAt
) {}
