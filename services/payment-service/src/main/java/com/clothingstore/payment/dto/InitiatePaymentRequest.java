package com.clothingstore.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Sent by the frontend after creating an order.
 * returnUrl / cancelUrl are the pages PayPal redirects the user back to.
 */
public record InitiatePaymentRequest(
        @NotNull
        UUID orderId,

        @NotNull @DecimalMin("0.01")
        BigDecimal amount,

        /** ISO 4217 currency code — e.g. "EUR", "USD". PayPal does not support RSD. */
        @NotBlank
        String currency,

        /** Page to redirect to after the user approves on PayPal. */
        @NotBlank
        String returnUrl,

        /** Page to redirect to if the user cancels on PayPal. */
        @NotBlank
        String cancelUrl
) {}
