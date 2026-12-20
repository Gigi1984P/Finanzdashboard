import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

const SHOPIFY_CLIENT_ID = process.env.SHOPIFY_CLIENT_ID || '53da8d38bd1eb30b3b4789d2401f0176';
const SHOPIFY_CLIENT_SECRET = process.env.SHOPIFY_CLIENT_SECRET;
const REDIRECT_URI = process.env.SHOPIFY_REDIRECT_URI || 'https://finanzdashboard-roan.vercel.app/api/shopify/callback';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://finanzdashboard-roan.vercel.app';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const shop = searchParams.get('shop');

  if (!code || !state || !shop) {
    return NextResponse.redirect(`${BASE_URL}/admin/integrations?error=missing_params`);
  }

  const stateResult = await pool.query('SELECT * FROM shopify_oauth_states WHERE state = $1', [state]);
  if (stateResult.rows.length === 0) {
    return NextResponse.redirect(`${BASE_URL}/admin/integrations?error=invalid_state`);
  }
  const stateData = stateResult.rows[0];

  // State löschen (einmalig verwenden)
  await pool.query('DELETE FROM shopify_oauth_states WHERE state = $1', [state]);

  // HMAC validieren (optional, für Sicherheit)
  const params: Record<string, string> = {};
  const urlParams = new URL(req.url).searchParams;
  urlParams.forEach((v, k) => { if (k !== 'hmac') params[k] = v; });

  // Token von Shopify holen
  const tokenUrl = `https://${shop}/admin/oauth/access_token`;
  const tokenRes = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: SHOPIFY_CLIENT_ID,
      client_secret: SHOPIFY_CLIENT_SECRET,
      code,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${BASE_URL}/admin/integrations?error=token_exchange_failed`);
  }

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

  if (!accessToken) {
    return NextResponse.redirect(`${BASE_URL}/admin/integrations?error=no_token`);
  }

  // Shop-Info holen
  const shopInfoRes = await fetch(`https://${shop}/admin/api/2024-01/shop.json`, {
    headers: { 'X-Shopify-Access-Token': accessToken },
  });
  const shopInfo = shopInfoRes.ok ? await shopInfoRes.json() : {};

  // In DB speichern
  await pool.query(`
    INSERT INTO shopify_connections (shop_domain, access_token, scope, shop_name, user_id, connected_at)
    VALUES ($1, $2, $3, $4, $5, NOW())
    ON CONFLICT (shop_domain) DO UPDATE SET
      access_token = $2, scope = $3, shop_name = $4, connected_at = NOW()
  `, [shop, accessToken, tokenData.scope, shopInfo.shop?.name || shop, stateData.user_id]);

  // Orders sync starten
  await syncShopifyOrders(shop, accessToken);

  return NextResponse.redirect(`${BASE_URL}/admin/integrations?shopify=connected`);
}

async function syncShopifyOrders(shop: string, accessToken: string) {
  try {
    const ordersRes = await fetch(`https://${shop}/admin/api/2024-01/orders.json?status=any&financial_status=paid&limit=250`, {
      headers: { 'X-Shopify-Access-Token': accessToken },
    });

    if (!ordersRes.ok) return;
    const data = await ordersRes.json();
    const orders = data.orders || [];

    for (const order of orders) {
      const totalPrice = Math.round(parseFloat(order.total_price) * 100);
      const createdAt = order.created_at;

      await pool.query(`
        INSERT INTO shopify_orders (
          order_id, shop_domain, name, total_price, currency, financial_status,
          customer_email, created_at, line_items_count
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (order_id, shop_domain) DO UPDATE SET
          total_price = $4, financial_status = $6, line_items_count = $9
      `, [
        String(order.id), shop, order.name, totalPrice, order.currency,
        order.financial_status, order.customer?.email || null, createdAt,
        order.line_items?.length || 0
      ]);
    }
  } catch (e) {
    console.error('Shopify sync error:', e);
  }
}
