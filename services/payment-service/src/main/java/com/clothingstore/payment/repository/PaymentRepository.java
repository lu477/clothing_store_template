package com.clothingstore.payment.repository;

import com.clothingstore.payment.dto.PaymentResponse;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import static com.clothingstore.payment.jooq.tables.Payments.PAYMENTS;

@Repository
@RequiredArgsConstructor
public class PaymentRepository {

    private final DSLContext dsl;

    public void create(UUID id, UUID orderId, String status,
                       BigDecimal amount, String currency, String customerEmail) {
        OffsetDateTime now = OffsetDateTime.now();
        dsl.insertInto(PAYMENTS)
                .set(PAYMENTS.ID, id)
                .set(PAYMENTS.ORDER_ID, orderId)
                .set(PAYMENTS.STATUS, status)
                .set(PAYMENTS.AMOUNT, amount)
                .set(PAYMENTS.CURRENCY, currency)
                .set(PAYMENTS.CUSTOMER_EMAIL, customerEmail)
                .set(PAYMENTS.CREATED_AT, now)
                .set(PAYMENTS.UPDATED_AT, now)
                .execute();
    }

    public Optional<PaymentResponse> findByOrderId(UUID orderId) {
        return dsl.selectFrom(PAYMENTS)
                .where(PAYMENTS.ORDER_ID.eq(orderId))
                .fetchOptional(this::toResponse);
    }

    public Optional<PaymentResponse> findByPaypalOrderId(String paypalOrderId) {
        return dsl.selectFrom(PAYMENTS)
                .where(PAYMENTS.PAYPAL_ORDER_ID.eq(paypalOrderId))
                .fetchOptional(this::toResponse);
    }

    /** After calling PayPal createOrder — store the PayPal ID and approval URL. */
    public void updatePaypalOrder(UUID id, String paypalOrderId,
                                   String approvalUrl, String status) {
        dsl.update(PAYMENTS)
                .set(PAYMENTS.PAYPAL_ORDER_ID, paypalOrderId)
                .set(PAYMENTS.APPROVAL_URL, approvalUrl)
                .set(PAYMENTS.STATUS, status)
                .set(PAYMENTS.UPDATED_AT, OffsetDateTime.now())
                .where(PAYMENTS.ID.eq(id))
                .execute();
    }

    /** After PayPal capture completes — update status (and optionally payerId). */
    public void updateStatus(UUID id, String status) {
        dsl.update(PAYMENTS)
                .set(PAYMENTS.STATUS, status)
                .set(PAYMENTS.UPDATED_AT, OffsetDateTime.now())
                .where(PAYMENTS.ID.eq(id))
                .execute();
    }

    public boolean existsByOrderId(UUID orderId) {
        return dsl.fetchExists(PAYMENTS, PAYMENTS.ORDER_ID.eq(orderId));
    }

    // ── Mapper ────────────────────────────────────────────────────────────────

    public Optional<String> findCustomerEmailByOrderId(UUID orderId) {
        return dsl.select(PAYMENTS.CUSTOMER_EMAIL)
                .from(PAYMENTS)
                .where(PAYMENTS.ORDER_ID.eq(orderId))
                .fetchOptional(PAYMENTS.CUSTOMER_EMAIL);
    }

    private PaymentResponse toResponse(org.jooq.Record r) {
        return new PaymentResponse(
                r.get(PAYMENTS.ID),
                r.get(PAYMENTS.ORDER_ID),
                r.get(PAYMENTS.PAYPAL_ORDER_ID),
                r.get(PAYMENTS.STATUS),
                r.get(PAYMENTS.AMOUNT),
                r.get(PAYMENTS.CURRENCY),
                r.get(PAYMENTS.APPROVAL_URL),
                r.get(PAYMENTS.CREATED_AT),
                r.get(PAYMENTS.UPDATED_AT)
        );
    }
}
