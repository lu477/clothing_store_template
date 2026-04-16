package com.clothingstore.payment.client.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Request body for POST /v2/checkout/orders.
 */
public record PayPalOrderRequest(
        String intent,

        @JsonProperty("purchase_units")
        List<PurchaseUnit> purchaseUnits,

        @JsonProperty("application_context")
        ApplicationContext applicationContext
) {
    public record PurchaseUnit(
            @JsonProperty("reference_id") String referenceId,
            Amount amount
    ) {}

    public record Amount(
            @JsonProperty("currency_code") String currencyCode,
            String value
    ) {}

    public record ApplicationContext(
            @JsonProperty("brand_name")  String brandName,
            @JsonProperty("return_url")  String returnUrl,
            @JsonProperty("cancel_url")  String cancelUrl,
            @JsonProperty("user_action") String userAction,
            @JsonProperty("landing_page") String landingPage
    ) {}
}
