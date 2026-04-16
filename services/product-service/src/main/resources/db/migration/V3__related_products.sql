-- Related products — stores a directed link from product → related product.
-- Queries check BOTH directions (product_id = X OR related_product_id = X)
-- so that a single admin action makes the link visible from either product's
-- detail page.
CREATE TABLE product_related (
    product_id         UUID NOT NULL,
    related_product_id UUID NOT NULL,

    CONSTRAINT pk_product_related       PRIMARY KEY (product_id, related_product_id),
    CONSTRAINT fk_related_source        FOREIGN KEY (product_id)         REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_related_target        FOREIGN KEY (related_product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT chk_no_self_relation     CHECK (product_id != related_product_id)
);

CREATE INDEX idx_product_related_source ON product_related (product_id);
CREATE INDEX idx_product_related_target ON product_related (related_product_id);
