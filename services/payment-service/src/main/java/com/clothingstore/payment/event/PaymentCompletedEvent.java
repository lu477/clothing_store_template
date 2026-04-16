package com.clothingstore.payment.event;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Published to "payment.completed" after a successful PayPal capture.
 *
 * Consumers:
 *   - order-service: update order status to PAID
 *   - notification-service: send payment confirmation email
 */
public record PaymentCompletedEvent(
        UUID paymentId,
        UUID orderId,
        String paypalOrderId,
        String customerEmail,
        BigDecimal amount,
        String currency,
        OffsetDateTime completedAt
) {}
