package com.clothingstore.payment.controller;

import com.clothingstore.payment.dto.InitiatePaymentRequest;
import com.clothingstore.payment.dto.PaymentResponse;
import com.clothingstore.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    /**
     * Step 1 — Initiate payment.
     * POST /api/v1/payments/initiate
     *
     * Creates a PayPal order and returns approvalUrl.
     * The frontend must redirect the customer to approvalUrl to authorise payment.
     */
    @PostMapping("/initiate")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse initiate(@Valid @RequestBody InitiatePaymentRequest request) {
        return paymentService.initiate(request);
    }

    /**
     * Step 2 — Capture payment.
     * POST /api/v1/payments/capture/{paypalOrderId}
     *
     * Called by the frontend after PayPal redirects back to returnUrl.
     * The paypalOrderId is the "token" query param PayPal adds to the returnUrl.
     */
    @PostMapping("/capture/{paypalOrderId}")
    public PaymentResponse capture(@PathVariable String paypalOrderId) {
        return paymentService.capture(paypalOrderId);
    }

    /**
     * GET /api/v1/payments/order/{orderId}
     * Fetch payment status for a given order.
     */
    @GetMapping("/order/{orderId}")
    public PaymentResponse getByOrderId(@PathVariable UUID orderId) {
        return paymentService.getByOrderId(orderId);
    }
}
