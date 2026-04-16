-- ─────────────────────────────────────────────────────────────────────────────
-- User Service — initial schema
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE users (
    id            UUID                     NOT NULL,
    email         VARCHAR(255)             NOT NULL,
    password_hash VARCHAR(255)             NOT NULL,
    first_name    VARCHAR(100)             NOT NULL,
    last_name     VARCHAR(100)             NOT NULL,
    -- CUSTOMER or ADMIN — enum logic lives in Java, VARCHAR keeps DDL parser happy
    role          VARCHAR(50)              NOT NULL,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT pk_users       PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE INDEX idx_users_email ON users (email);
