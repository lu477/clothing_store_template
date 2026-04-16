-- Change the products → categories FK so that deleting a category sets
-- category_id to NULL on all products that used it, rather than blocking the delete.
ALTER TABLE products
    DROP CONSTRAINT fk_products_category,
    ADD CONSTRAINT fk_products_category
        FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL;
