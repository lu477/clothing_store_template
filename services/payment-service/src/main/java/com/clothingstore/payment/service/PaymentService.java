package com.clothingstore.payment.service;

import com.clothingstore.payment.client.PayPalClient;
import com.clothingstore.payment.client.dto.PayPalCaptureResponse;
import com.clothingstore.payment.client.dto.PayPalOrderResponse;
import com.clothingstore.payment.domain.PaymentStatus;
import com.clothingstore.payment.dto.InitiatePaymentRequest;
import com.clothingstore.payment.dto.PaymentResponse;
import com.clothingstore.payment.event.OrderCreatedEvent;
import com.clothingstore.payment.event.PaymentCompletedEvent;
import com.clothingstore.payment.event.PaymentFailedEvent;
import com.clothingstore.payment.exception.NotFoundException;
import com.clothingstore.payment.exception.PaymentException;
import com.clothingstore.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PayPalClient payPalClient;
    private final PaymentEventPublisher eventPublisher;

    @Value("${paypal.default-currency}")
    private String defaultCurrency;

    // ── Kafka consumer entry point ─────────────────────────────────────────────

    /**
     * Called when an order.created event arrives.
     * Pre-creates a PENDING payment record so the record exists before
     * the frontend calls /initiate.
     */
    public void handleOrderCreated(OrderCreatedEvent event) {
        if (paymentRepository.existsByOrderId(event.orderId())) {
            log.debug("Payment record already exists for orderId={} — skipping", event.orderId());
            return;
        }

        paymentRepository.create(
                UUID.randomUUID(),
                event.orderId(),
                PaymentStatus.PENDING.name(),
                event.totalAmount(),
                defaultCurrency,
                event.customerEmail()
        );
        log.debug("Created PENDING payment for orderId={}", event.orderId());
    }

    // ── REST entry points ─────────────────────────────────────────────────────

    /**
     * Initiates a PayPal payment for an existing order.
     * Creates the PayPal order and returns the approval URL for the frontend to redirect to.
     */
    public PaymentResponse initiate(InitiatePaymentRequest req) {
        // Upsert — create record if Kafka event hasn't arrived yet
        if (!paymentRepository.existsByOrderId(req.orderId())) {
            paymentRepository.create(
                    UUID.randomUUID(),
                    req.orderId(),
                    PaymentStatus.PENDING.name(),
                    req.amount(),
                    req.currency(),
                    null   // email unknown at this point — populated by order.created consumer
            );
        }

        PaymentResponse payment = paymentRepository.findByOrderId(req.orderId())
                .orElseThrow(() -> new NotFoundException("Payment not found for orderId: " + req.orderId()));

        if (PaymentStatus.COMPLETED.name().equals(payment.status())) {
            throw new PaymentException("Payment for order " + req.orderId() + " is already completed");
        }

        PayPalOrderResponse paypalOrder = payPalClient.createOrder(
                req.orderId().toString(),
                req.amount(),
                req.currency(),
                req.returnUrl(),
                req.cancelUrl()
        );

        String approvalUrl = paypalOrder.approvalUrl()
                .orElseThrow(() -> new PaymentException("PayPal did not return an approval URL"));

        paymentRepository.updatePaypalOrder(
                payment.id(),
                paypalOrder.id(),
                approvalUrl,
                PaymentStatus.AWAITING_APPROVAL.name()
        );

        return paymentRepository.findByOrderId(req.orderId())
                .orElseThrow();
    }

    /**
     * Captures a PayPal payment after the user has approved it.
     * The frontend calls this with the paypalOrderId from the return URL query param.
     */
    public PaymentResponse capture(String paypalOrderId) {
        PaymentResponse payment = paymentRepository.findByPaypalOrderId(paypalOrderId)
                .orElseThrow(() -> new NotFoundException("Payment not found for PayPal order: " + paypalOrderId));

        if (!PaymentStatus.AWAITING_APPROVAL.name().equals(payment.status())) {
            throw new PaymentException("Payment is not in AWAITING_APPROVAL state — current: " + payment.status());
        }

        String customerEmail = paymentRepository.findCustomerEmailByOrderId(payment.orderId())
                .orElse(null);

        try {
            PayPalCaptureResponse capture = payPalClient.captureOrder(paypalOrderId);

            if (capture.isCompleted()) {
                paymentRepository.updateStatus(payment.id(), PaymentStatus.COMPLETED.name());
                eventPublisher.publishCompleted(new PaymentCompletedEvent(
                        payment.id(),
                        payment.orderId(),
                        paypalOrderId,
                        customerEmail,
                        payment.amount(),
                        payment.currency(),
                        OffsetDateTime.now()
                ));
                log.info("Payment COMPLETED for orderId={}", payment.orderId());
            } else {
                paymentRepository.updateStatus(payment.id(), PaymentStatus.FAILED.name());
                eventPublisher.publishFailed(new PaymentFailedEvent(
                        payment.id(),
                        payment.orderId(),
                        customerEmail,
                        "PayPal capture status: " + capture.status(),
                        OffsetDateTime.now()
                ));
                log.warn("Payment FAILED for orderId={} — PayPal status={}", payment.orderId(), capture.status());
            }
        } catch (PaymentException e) {
            paymentRepository.updateStatus(payment.id(), PaymentStatus.FAILED.name());
            eventPublisher.publishFailed(new PaymentFailedEvent(
                    payment.id(),
                    payment.orderId(),
                    customerEmail,
                    e.getMessage(),
                    OffsetDateTime.now()
            ));
            throw e;
        }

        return paymentRepository.findByPaypalOrderId(paypalOrderId).orElseThrow();
    }

    public PaymentResponse getByOrderId(UUID orderId) {
        return paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new NotFoundException("Payment not found for orderId: " + orderId));
    }
}
