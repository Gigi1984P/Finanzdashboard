CREATE TABLE IF NOT EXISTS stripe_payments (
  id SERIAL PRIMARY KEY,
  stripe_id VARCHAR(255) UNIQUE NOT NULL,
  amount BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL,
  status VARCHAR(50) NOT NULL,
  customer_email VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_stripe_payments_created ON stripe_payments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_status ON stripe_payments(status);
