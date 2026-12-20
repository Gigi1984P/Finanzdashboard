import type { VercelRequest, VercelResponse } from '@vercel/node';
import express from 'express';

const app = express();
app.use(express.json());

// Simple in-memory data (no Postgres on Vercel serverless without external DB)
const portfolios = [
  { id: 1, name: 'Bitcoin Depot', symbol: 'BTC', amount: 0.5, avg_price: 45000, current_price: 52000, currency: 'EUR' },
  { id: 2, name: 'Ethereum Depot', symbol: 'ETH', amount: 5.0, avg_price: 2800, current_price: 3100, currency: 'EUR' },
  { id: 3, name: 'Tesla Aktien', symbol: 'TSLA', amount: 10, avg_price: 180, current_price: 220, currency: 'USD' },
];

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', env: 'vercel' });
});

app.get('/api/dashboard', (_req, res) => {
  res.json({ portfolios, transactions: [] });
});

app.post('/api/upload', (req, res) => {
  const { data, filename } = req.body;
  res.json({ success: true, filename, rows: data?.length || 0 });
});

// Export handler for Vercel
export default (req: VercelRequest, res: VercelResponse) => {
  app(req as any, res as any);
};
