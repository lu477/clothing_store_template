package com.clothingstore.payment.client;

import com.clothingstore.payment.client.dto.*;
import com.clothingstore.payment.exception.PaymentException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

/**
 * Thin wrapper around the PayPal Orders API v2.
 * Uses Spring's RestClient — no PayPal SDK needed.
 *
 * Token is cached in memory and refreshed 60 seconds before expiry.
 */
@Component
@Slf4j
public class PayPalClient {

    private final RestClient restClient;
    private final String clientId;
    private final String clientSecret;
    private final String brandName;

    private volatile String cachedToken;
    private volatile Instant tokenExpiry = Instant.EPOCH;

    public PayPalClient(
            @Value("${paypal.client-id}") String clientId,
            @Value("${paypal.client-secret}") String clientSecret,
            @Value("${paypal.base-url}") String baseUrl,
            @Value("${paypal.brand-name}") String brandName) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.brandName = brandName;
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    }

    /**
     * Creates a PayPal order and returns the response containing the approval URL.
     * The customer must be redirected to approvalUrl to authorise the payment.
     */
    public PayPalOrderResponse createOrder(String referenceId, BigDecimal amount,
                                           String currency, String returnUrl, String cancelUrl) {
        var request = new PayPalOrderRequest(
                "CAPTURE",
                List.of(new PayPalOrderRequest.PurchaseUnit(
                        referenceId,
                        new PayPalOrderRequest.Amount(currency, amount.toPlainString())
                )),
                new PayPalOrderRequest.ApplicationContext(
                        brandName, returnUrl, cancelUrl, "PAY_NOW", "NO_PREFERENCE"
                )
        );

        try {
            PayPalOrderResponse response = restClient.post()
                    .uri("/v2/checkout/orders")
                    .header("Authorization", "Bearer " + getAccessToken())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(PayPalOrderResponse.class);

            log.debug("PayPal order created: id={} status={}", response.id(), response.status());
            return response;
        } catch (RestClientException e) {
            throw new PaymentException("Failed to create PayPal order: " + e.getMessage(), e);
        }
    }

    /**
     * Captures an approved PayPal order.
     * Call this after the customer has approved the payment at the approval URL.
     */
    public PayPalCaptureResponse captureOrder(String paypalOrderId) {
        try {
            PayPalCaptureResponse response = restClient.post()
                    .uri("/v2/checkout/orders/{id}/capture", paypalOrderId)
                    .header("Authorization", "Bearer " + getAccessToken())
                    .contentType(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(PayPalCaptureResponse.class);

            log.debug("PayPal capture: orderId={} status={}", paypalOrderId, response.status());
            return response;
        } catch (RestClientException e) {
            throw new PaymentException("Failed to capture PayPal order " + paypalOrderId + ": " + e.getMessage(), e);
        }
    }

    // ── Token management ──────────────────────────────────────────────────────

    private synchronized String getAccessToken() {
        if (cachedToken != null && Instant.now().isBefore(tokenExpiry)) {
            return cachedToken;
        }

        log.debug("Fetching new PayPal access token");
        String credentials = Base64.getEncoder()
                .encodeToString((clientId + ":" + clientSecret).getBytes());

        try {
            PayPalTokenResponse resp = restClient.post()
                    .uri("/v1/oauth2/token")
                    .header("Authorization", "Basic " + credentials)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body("grant_type=client_credentials")
                    .retrieve()
                    .body(PayPalTokenResponse.class);

            cachedToken = resp.accessToken();
            // Refresh 60 seconds before actual expiry
            tokenExpiry = Instant.now().plusSeconds(resp.expiresIn() - 60);
            return cachedToken;
        } catch (RestClientException e) {
            throw new PaymentException("Failed to obtain PayPal access token: " + e.getMessage(), e);
        }
    }
}
