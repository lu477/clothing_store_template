package com.clothingstore.notification.event;

import java.time.OffsetDateTime;
import java.util.UUID;

public record OrderCancelledEvent(
        UUID orderId,
        String customerEmail,
        OffsetDateTime cancelledAt
) {}
