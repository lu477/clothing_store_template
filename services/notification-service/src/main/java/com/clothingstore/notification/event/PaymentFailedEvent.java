package com.clothingstore.notification.event;

import java.time.OffsetDateTime;
import java.util.UUID;

public record PaymentFailedEvent(
        UUID paymentId,
        UUID orderId,
        String customerEmail,
        String reason,
        OffsetDateTime failedAt
) {}
