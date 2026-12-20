CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  account_name VARCHAR(255) NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount BIGINT NOT NULL,
  category VARCHAR(50) DEFAULT 'sonstiges',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stripe_charges_detail (
  id SERIAL PRIMARY KEY,
  stripe_account_id INTEGER REFERENCES stripe_accounts(id),
  stripe_charge_id VARCHAR(255) UNIQUE NOT NULL,
  amount BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL,
  status VARCHAR(50) NOT NULL,
  customer_email VARCHAR(255),
  description TEXT,
  paid BOOLEAN DEFAULT false,
  refunded BOOLEAN DEFAULT false,
  created_at TIMESTAMP,
  metadata JSONB
);

CREATE TABLE IF NOT EXISTS alerts (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  threshold INTEGER DEFAULT 20,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exports (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  format VARCHAR(10) NOT NULL,
  month VARCHAR(7),
  data JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
