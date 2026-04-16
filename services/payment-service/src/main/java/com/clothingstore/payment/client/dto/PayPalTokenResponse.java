package com.clothingstore.payment.client.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record PayPalTokenResponse(
        @JsonProperty("access_token") String accessToken,
        @JsonProperty("expires_in") long expiresIn
) {}
