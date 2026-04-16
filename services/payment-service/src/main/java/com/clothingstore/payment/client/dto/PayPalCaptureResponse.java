package com.clothingstore.payment.client.dto;

import java.util.List;

/**
 * Response from POST /v2/checkout/orders/{id}/capture.
 * status will be "COMPLETED" on success.
 */
public record PayPalCaptureResponse(
        String id,
        String status,
        List<PayPalLink> links
) {
    public boolean isCompleted() {
        return "COMPLETED".equalsIgnoreCase(status);
    }
}
