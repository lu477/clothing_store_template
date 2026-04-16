-- ─────────────────────────────────────────────────────────────────────────────
-- Order Service — initial schema
--
-- The order-service owns this database entirely.
-- It stores a snapshot of product/variant info at time of purchase so that
-- historical orders are accurate even if products change later.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE orders (
    id               UUID                     NOT NULL,
    customer_email   VARCHAR(255)             NOT NULL,
    -- Stored as VARCHAR so JOOQ DDL parser stays simple; enum logic lives in Java
    status           VARCHAR(50)              NOT NULL,
    total_amount     DECIMAL(10, 2)           NOT NULL,
    shipping_address TEXT,
    notes            TEXT,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pk_orders PRIMARY KEY (id)
);

-- Each row is one line item in an order.
-- product_name, sku, size, color are snapshotted at order time — intentional.
CREATE TABLE order_items (
    id           UUID           NOT NULL,
    order_id     UUID           NOT NULL,
    product_id   UUID           NOT NULL,
    variant_id   UUID           NOT NULL,
    product_name VARCHAR(255)   NOT NULL,
    sku          VARCHAR(100)   NOT NULL,
    size         VARCHAR(50),
    color        VARCHAR(50),
    quantity     INTEGER        NOT NULL,
    unit_price   DECIMAL(10, 2) NOT NULL,

    CONSTRAINT pk_order_items        PRIMARY KEY (id),
    CONSTRAINT fk_order_items_order  FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT chk_quantity_positive CHECK (quantity > 0),
    CONSTRAINT chk_price_positive    CHECK (unit_price > 0)
);

CREATE INDEX idx_orders_customer_email ON orders (customer_email);
CREATE INDEX idx_orders_status         ON orders (status);
CREATE INDEX idx_order_items_order_id  ON order_items (order_id);
