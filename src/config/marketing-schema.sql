-- Marketing Channels + Campaigns für ROI Tracking
-- Kanäle: Google Ads, Facebook, LinkedIn, Email, etc.

CREATE TABLE IF NOT EXISTS marketing_channels (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL, -- paid_ads, social, email, seo, affiliate, other
  color VARCHAR(50) DEFAULT '#3b82f6',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id SERIAL PRIMARY KEY,
  channel_id INTEGER REFERENCES marketing_channels(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  budget DECIMAL(10,2) NOT NULL DEFAULT 0, -- in €
  spent DECIMAL(10,2) DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE,
  revenue_attributed DECIMAL(10,2) DEFAULT 0, -- zugeordnete Einnahmen
  clicks INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Eindeutigkeit: pro Kanal nur eine Kampagne pro Name
CREATE UNIQUE INDEX IF NOT EXISTS idx_campaigns_channel_name ON marketing_campaigns(channel_id, name);

-- Demo-Daten
INSERT INTO marketing_channels (name, category, color) VALUES
  ('Google Ads', 'paid_ads', '#ea4335'),
  ('Facebook Ads', 'paid_ads', '#1877f2'),
  ('LinkedIn Ads', 'paid_ads', '#0a66c2'),
  ('Email Marketing', 'email', '#10b981'),
  ('SEO / Content', 'seo', '#f59e0b'),
  ('Affiliate', 'affiliate', '#8b5cf6')
ON CONFLICT DO NOTHING;

-- Demo-Kampagnen (nur wenn leer)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM marketing_campaigns LIMIT 1) THEN
    INSERT INTO marketing_campaigns (channel_id, name, budget, spent, start_date, end_date, revenue_attributed, clicks, impressions, conversions, active)
    SELECT c.id, 'Test Kampagne ' || c.name, 1000, 750, '2026-01-01', '2026-12-31', 3500, 5000, 50000, 150, true
    FROM marketing_channels c;
  END IF;
END $$;
