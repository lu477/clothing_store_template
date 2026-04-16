-- Creates one database per microservice.
-- Postgres runs this on first startup via docker-entrypoint-initdb.d.
-- Each service owns its own schema — services must NEVER query each other's DB directly.

CREATE DATABASE product_db;
CREATE DATABASE order_db;
CREATE DATABASE user_db;
CREATE DATABASE payment_db;
