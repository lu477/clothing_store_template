package com.clothingstore.payment.domain;

public enum PaymentStatus {
    /** Order received from Kafka — payment not yet initiated via PayPal. */
    PENDING,
    /** PayPal order created — user must approve at the PayPal approval URL. */
    AWAITING_APPROVAL,
    /** User approved and payment successfully captured. */
    COMPLETED,
    /** PayPal capture failed or PayPal returned an error. */
    FAILED,
    /** User cancelled at PayPal or order was cancelled before capture. */
    CANCELLED
}
