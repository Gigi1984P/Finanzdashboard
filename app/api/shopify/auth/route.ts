import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

const SHOPIFY_CLIENT_ID = process.env.SHOPIFY_CLIENT_ID || '09b80c5606f2f65246cc73a980342f63';
const SHOPIFY_CLIENT_SECRET = process.env.SHOPIFY_CLIENT_SECRET || '';
const REDIRECT_URI = process.env.SHOPIFY_REDIRECT_URI || 'https://finanzdashboard-roan.vercel.app/api/shopify/callback';

function getShopifyAuthUrl(shop: string, state: string) {
  const cleanShop = shop.replace('.myshopify.com', '') + '.myshopify.com';
  return `https://${cleanShop}/admin/oauth/authorize?client_id=${SHOPIFY_CLIENT_ID}&scope=read_orders,read_products,read_customers&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&state=${state}`;
}

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const shop = searchParams.get('shop');
  if (!shop) return NextResponse.json({ error: 'Shop fehlt' }, { status: 400 });

  const state = crypto.randomBytes(16).toString('hex');
  const userId = (decoded as any).userId;

  // State speichern
  await pool.query(
    'INSERT INTO shopify_oauth_states (state, shop, user_id, created_at) VALUES ($1, $2, $3, NOW()) ON CONFLICT (state) DO UPDATE SET shop = $2, user_id = $3, created_at = NOW()',
    [state, shop, userId]
  );

  const authUrl = getShopifyAuthUrl(shop, state);
  return NextResponse.json({ authUrl });
}
