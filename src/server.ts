import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Pool } from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'finanzdashboard',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || '',
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Healthcheck
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT NOW() as now');
    res.json({ status: 'ok', db: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'error', message: (err as Error).message });
  }
});

// Dashboard data
app.get('/api/dashboard', async (_req: Request, res: Response) => {
  try {
    const portfolios = await pool.query('SELECT * FROM portfolios ORDER BY name');
    const transactions = await pool.query(
      'SELECT * FROM transactions ORDER BY date DESC LIMIT 100'
    );
    res.json({ portfolios: portfolios.rows, transactions: transactions.rows });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Upload CSV/XLSX via TabularJS (client-side parsing, server stores)
app.post('/api/upload', async (req: Request, res: Response) => {
  try {
    const { data, filename } = req.body;
    // Store raw data in uploads table
    await pool.query(
      'INSERT INTO uploads (filename, data, created_at) VALUES ($1, $2, NOW()) RETURNING id',
      [filename, JSON.stringify(data)]
    );
    res.json({ success: true, rows: data.length });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Finanzdashboard running on http://localhost:${PORT}`);
});
