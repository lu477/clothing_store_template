package com.clothingstore.payment.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record PaymentResponse(
        UUID id,
        UUID orderId,
        String paypalOrderId,
        String status,
        BigDecimal amount,
        String currency,
        /** Non-null when status is AWAITING_APPROVAL — redirect the user here. */
        String approvalUrl,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {}
