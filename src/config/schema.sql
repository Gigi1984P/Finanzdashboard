DROP TABLE IF EXISTS transactions, portfolios, uploads CASCADE;

CREATE TABLE portfolios (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  symbol VARCHAR(20) NOT NULL,
  amount DECIMAL(18, 8) NOT NULL DEFAULT 0,
  avg_price DECIMAL(18, 2) NOT NULL DEFAULT 0,
  current_price DECIMAL(18, 2),
  currency VARCHAR(3) DEFAULT 'EUR',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER REFERENCES portfolios(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('buy','sell','dividend')),
  symbol VARCHAR(20) NOT NULL,
  amount DECIMAL(18, 8) NOT NULL,
  price DECIMAL(18, 2) NOT NULL,
  total DECIMAL(18, 2) NOT NULL,
  fee DECIMAL(18, 2) DEFAULT 0,
  date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE uploads (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Beispieldaten
INSERT INTO portfolios (name, symbol, amount, avg_price, current_price, currency)
VALUES
  ('Bitcoin Depot', 'BTC', 0.5, 45000.00, 52000.00, 'EUR'),
  ('Ethereum Depot', 'ETH', 5.0, 2800.00, 3100.00, 'EUR'),
  ('Tesla Aktien', 'TSLA', 10.0, 180.00, 220.00, 'USD');
