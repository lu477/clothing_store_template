package com.clothingstore.payment.client.dto;

import java.util.List;
import java.util.Optional;

/**
 * Response from POST /v2/checkout/orders.
 */
public record PayPalOrderResponse(
        String id,
        String status,
        List<PayPalLink> links
) {
    /** Finds the "approve" link — the URL we redirect the customer to. */
    public Optional<String> approvalUrl() {
        if (links == null) return Optional.empty();
        return links.stream()
                .filter(l -> "approve".equalsIgnoreCase(l.rel()))
                .map(PayPalLink::href)
                .findFirst();
    }
}
