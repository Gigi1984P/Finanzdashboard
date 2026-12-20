CREATE TABLE IF NOT EXISTS stripe_accounts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  secret_key VARCHAR(255) NOT NULL,
  mode VARCHAR(10) DEFAULT 'live' CHECK (mode IN ('live', 'test')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS account_name VARCHAR(255);
ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS account_id INTEGER REFERENCES stripe_accounts(id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_account ON stripe_payments(account_id);
