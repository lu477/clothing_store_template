package com.clothingstore.order.domain;

/**
 * Lifecycle of an order.
 *
 *  PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
 *      └──────────────────────────────────────→ CANCELLED
 */
public enum OrderStatus {
    PENDING,
    CONFIRMED,
    PROCESSING,
    SHIPPED,
    DELIVERED,
    CANCELLED
}
