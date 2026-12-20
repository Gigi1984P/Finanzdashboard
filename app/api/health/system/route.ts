import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  const health = { db: 'unknown', stripe: 'unknown', shopify: 'unknown' };

  try {
    await pool.query('SELECT NOW()');
    health.db = 'ok';
  } catch { health.db = 'error'; }

  // Stripe testen: prüfe ob Accounts existieren
  try {
    const stripe = await pool.query('SELECT COUNT(*) FROM stripe_accounts WHERE active = true');
    health.stripe = stripe.rows[0].count > 0 ? 'ok' : 'warning';
  } catch { health.stripe = 'error'; }

  // Shopify testen: prüfe ob Shops verbunden
  try {
    const shopify = await pool.query('SELECT COUNT(*) FROM shopify_shops');
    health.shopify = shopify.rows[0].count > 0 ? 'ok' : 'warning';
  } catch { health.shopify = 'error'; }

  return NextResponse.json(health);
}
