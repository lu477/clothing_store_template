package com.clothingstore.notification.event;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record PaymentCompletedEvent(
        UUID paymentId,
        UUID orderId,
        String paypalOrderId,
        String customerEmail,
        BigDecimal amount,
        String currency,
        OffsetDateTime completedAt
) {}
