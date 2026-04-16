package com.clothingstore.payment.client.dto;

public record PayPalLink(
        String href,
        String rel,
        String method
) {}
