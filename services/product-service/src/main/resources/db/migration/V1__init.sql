-- ─────────────────────────────────────────────────────────────────────────────
-- Product Service — initial schema
--
-- Design notes:
--   • UUIDs are generated in Java (UUID.randomUUID()), not the DB, so this
--     file stays compatible with JOOQ's DDL parser (no gen_random_uuid()).
--   • Timestamps are also set in Java so the DDL stays parser-friendly.
--   • A clothing product has: base info → variants (size/colour combos) → images.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE categories (
    id         UUID                     NOT NULL,
    name       VARCHAR(255)             NOT NULL,
    slug       VARCHAR(255)             NOT NULL,
    parent_id  UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pk_categories         PRIMARY KEY (id),
    CONSTRAINT uk_categories_slug    UNIQUE (slug),
    CONSTRAINT fk_categories_parent  FOREIGN KEY (parent_id) REFERENCES categories (id)
);

CREATE TABLE products (
    id          UUID                     NOT NULL,
    name        VARCHAR(255)             NOT NULL,
    description TEXT,
    base_price  DECIMAL(10, 2)           NOT NULL,
    category_id UUID,
    is_active   BOOLEAN                  NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pk_products          PRIMARY KEY (id),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
);

-- Each variant = one size+colour combination with its own SKU and stock count.
-- price_override is NULL when the variant uses the product's base_price.
CREATE TABLE product_variants (
    id             UUID           NOT NULL,
    product_id     UUID           NOT NULL,
    sku            VARCHAR(100)   NOT NULL,
    size           VARCHAR(50),
    color          VARCHAR(50),
    stock_quantity INTEGER        NOT NULL,
    price_override DECIMAL(10, 2),
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pk_product_variants       PRIMARY KEY (id),
    CONSTRAINT uk_product_variants_sku   UNIQUE (sku),
    CONSTRAINT fk_variants_product       FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT chk_stock_non_negative    CHECK (stock_quantity >= 0)
);

CREATE TABLE product_images (
    id         UUID         NOT NULL,
    product_id UUID         NOT NULL,
    url        VARCHAR(500) NOT NULL,
    alt_text   VARCHAR(255),
    is_primary BOOLEAN      NOT NULL,
    sort_order INTEGER      NOT NULL,

    CONSTRAINT pk_product_images     PRIMARY KEY (id),
    CONSTRAINT fk_images_product     FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);

-- Indexes for common query patterns
CREATE INDEX idx_products_category  ON products (category_id);
CREATE INDEX idx_products_active    ON products (is_active);
CREATE INDEX idx_variants_product   ON product_variants (product_id);
CREATE INDEX idx_images_product     ON product_images (product_id);
