import type { VercelRequest, VercelResponse } from '@vercel/node';
import express from 'express';
import { Pool } from 'pg';
import { login, register, verifyToken, getUserById } from '../src/config/auth.js';

const app = express();
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  ssl: { rejectUnauthorized: false },
});

// Auth-Middleware
function authMiddleware(req: any, res: any, next: any) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Nicht authentifiziert' });

  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'Token ungültig' });

  req.user = decoded;
  next();
}

// ─── AUTH ROUTES ───
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const user = await register(email, password, name);
    res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await login(email, password);
    if (!result) return res.status(401).json({ error: 'E-Mail oder Passwort falsch' });
    res.json({ success: true, token: result.token, user: result.user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, async (req: any, res) => {
  const user = await getUserById(req.user.id);
  res.json({ user });
});

// ─── GESCHÜTZTE ROUTEN ───
app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as now');
    res.json({ status: 'ok', db: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'error', message: (err as Error).message });
  }
});

app.get('/api/dashboard', authMiddleware, async (_req, res) => {
  try {
    const portfolios = await pool.query('SELECT * FROM portfolios ORDER BY name');
    const transactions = await pool.query('SELECT * FROM transactions ORDER BY date DESC LIMIT 100');
    res.json({ portfolios: portfolios.rows, transactions: transactions.rows });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/upload', authMiddleware, async (req, res) => {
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
