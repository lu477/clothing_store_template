-- Add customer email so payment events can be self-contained
-- (notification-service needs it without calling order-service)
-- IF NOT EXISTS: safe for fresh installs (V1 already has the column) and existing DBs alike
ALTER TABLE payments ADD COLUMN IF NOT EXISTS customer_email VARCHAR(255);
