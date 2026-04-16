package com.clothingstore.notification.event;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record OrderCreatedEvent(
        UUID orderId,
        String customerEmail,
        BigDecimal totalAmount,
        String shippingAddress,
        List<OrderItemEvent> items,
        OffsetDateTime createdAt
) {}
