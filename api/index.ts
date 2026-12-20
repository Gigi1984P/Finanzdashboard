import type { VercelRequest, VercelResponse } from '@vercel/node';
import express from 'express';
import { Pool } from 'pg';

const app = express();
app.use(express.json());

// Global pool for serverless reuse
const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  ssl: { rejectUnauthorized: false },
});

app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as now');
    res.json({ status: 'ok', db: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'error', message: (err as Error).message });
  }
});

app.get('/api/dashboard', async (_req, res) => {
  try {
    const portfolios = await pool.query('SELECT * FROM portfolios ORDER BY name');
    const transactions = await pool.query('SELECT * FROM transactions ORDER BY date DESC LIMIT 100');
    res.json({ portfolios: portfolios.rows, transactions: transactions.rows });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/upload', async (req, res) => {
  try {
    const { data, filename } = req.body;
    await pool.query(
      'INSERT INTO uploads (filename, data, created_at) VALUES ($1, $2, NOW()) RETURNING id',
      [filename, JSON.stringify(data)]
    );
    res.json({ success: true, rows: data.length });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Export handler for Vercel
export default (req: VercelRequest, res: VercelResponse) => {
  app(req as any, res as any);
};
