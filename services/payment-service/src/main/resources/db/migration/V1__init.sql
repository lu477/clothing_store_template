-- ─────────────────────────────────────────────────────────────────────────────
-- Payment Service — initial schema
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE payments (
    id              UUID                     NOT NULL,
    order_id        UUID                     NOT NULL,
    -- PayPal's own order ID, set once we call the PayPal API
    paypal_order_id VARCHAR(100),
    -- PENDING → AWAITING_APPROVAL → COMPLETED | FAILED | CANCELLED
    status          VARCHAR(50)              NOT NULL,
    amount          NUMERIC(10, 2)           NOT NULL,
    currency        VARCHAR(3)               NOT NULL,
    -- URL the user is redirected to for PayPal approval
    approval_url    TEXT,
    -- PayerID returned by PayPal after user approves — needed for capture
    payer_id        VARCHAR(100),
    customer_email  VARCHAR(255),
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pk_payments          PRIMARY KEY (id),
    CONSTRAINT uk_payments_order_id UNIQUE (order_id)
);

-- Fast lookup when PayPal redirects back with token (= paypal_order_id)
CREATE INDEX idx_payments_paypal_order_id ON payments (paypal_order_id);
