// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const shops = await pool.query('SELECT * FROM shopify_connections');
    let totalSynced = 0;

    for (const shop of shops.rows) {
      const count = await syncShopifyOrders(shop.shop_domain, shop.access_token);
      totalSynced += count;
    }

    return NextResponse.json({ success: true, synced: totalSynced });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function syncShopifyOrders(shop: string, accessToken: string) {
  let count = 0;
  let url = `https://${shop}/admin/api/2024-01/orders.json?status=any&financial_status=paid&limit=250`;
  
  while (url) {
    const res = await fetch(url, {
      headers: { 'X-Shopify-Access-Token': accessToken },
    });
    if (!res.ok) break;
    
    const data = await res.json();
    const orders = data.orders || [];
    
    for (const order of orders) {
      const totalPrice = Math.round(parseFloat(order.total_price) * 100);
      await pool.query(`
        INSERT INTO shopify_orders (order_id, shop_domain, name, total_price, currency, financial_status, customer_email, created_at, line_items_count)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (order_id, shop_domain) DO UPDATE SET
          total_price = $4, financial_status = $6, line_items_count = $9
      `, [
        String(order.id), shop, order.name, totalPrice, order.currency,
        order.financial_status, order.customer?.email || null, order.created_at,
        order.line_items?.length || 0
      ]);
      count++;
    }
    
    const linkHeader = res.headers.get('link');
    url = null;
    if (linkHeader) {
      const match = linkHeader.match(/<([^>]+)>; rel="next"/);
      if (match) url = match[1];
    }
  }
  
  return count;
}
