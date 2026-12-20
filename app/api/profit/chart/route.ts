import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    // Letzte 12 Monate generieren
    const months: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push(d.toISOString().slice(0, 7));
    }

    // Stripe Revenue per Monat
    const stripeResult = await pool.query(`
      SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') as month, COALESCE(SUM(amount), 0) as revenue
      FROM stripe_payments
      WHERE created_at >= date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', created_at)
      ORDER BY month
    `);

    // Shopify Revenue per Monat
    const shopifyResult = await pool.query(`
      SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') as month, COALESCE(SUM(total_price), 0) as revenue
      FROM shopify_orders
      WHERE created_at >= date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', created_at)
      ORDER BY month
    `);

    // Expenses per Monat
    const expenseResult = await pool.query(`
      SELECT to_char(date_trunc('month', date), 'YYYY-MM') as month, COALESCE(SUM(amount), 0) as expenses
      FROM expenses
      WHERE date >= date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', date)
      ORDER BY month
    `);

    // Map bauen
    const stripeMap = Object.fromEntries(stripeResult.rows.map(r => [r.month, Number(r.revenue) / 100]));
    const shopifyMap = Object.fromEntries(shopifyResult.rows.map(r => [r.month, Number(r.revenue) / 100]));
    const expenseMap = Object.fromEntries(expenseResult.rows.map(r => [r.month, Number(r.expenses) / 100]));

    const data = months.map(m => ({
      month: m,
      stripe: stripeMap[m] || 0,
      shopify: shopifyMap[m] || 0,
      expenses: expenseMap[m] || 0,
      profit: (stripeMap[m] || 0) + (shopifyMap[m] || 0) - (expenseMap[m] || 0),
    }));

    // Vorjahr: letzte 12 Monate vor den aktuellen 12 Monaten
    const prevMonths: string[] = [];
    for (let i = 23; i >= 12; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      prevMonths.push(d.toISOString().slice(0, 7));
    }

    // ...
    // Vorjahr Stripe
    const prevStripeResult = await pool.query(`
      SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') as month, COALESCE(SUM(amount), 0) as revenue
      FROM stripe_payments
      WHERE created_at >= date_trunc('month', NOW()) - interval '23 months'
        AND created_at < date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', created_at)
      ORDER BY month
    `);

    // Vorjahr Shopify
    const prevShopifyResult = await pool.query(`
      SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') as month, COALESCE(SUM(total_price), 0) as revenue
      FROM shopify_orders
      WHERE created_at >= date_trunc('month', NOW()) - interval '23 months'
        AND created_at < date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', created_at)
      ORDER BY month
    `);

    // Vorjahr Expenses
    const prevExpenseResult = await pool.query(`
      SELECT to_char(date_trunc('month', date), 'YYYY-MM') as month, COALESCE(SUM(amount), 0) as expenses
      FROM expenses
      WHERE date >= date_trunc('month', NOW()) - interval '23 months'
        AND date < date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', date)
      ORDER BY month
    `);

    const prevStripeMap = Object.fromEntries(prevStripeResult.rows.map(r => [r.month, Number(r.revenue) / 100]));
    const prevShopifyMap = Object.fromEntries(prevShopifyResult.rows.map(r => [r.month, Number(r.revenue) / 100]));
    const prevExpenseMap = Object.fromEntries(prevExpenseResult.rows.map(r => [r.month, Number(r.expenses) / 100]));

    const prevData = prevMonths.map(m => ({
      month: m,
      stripe: prevStripeMap[m] || 0,
      shopify: prevShopifyMap[m] || 0,
      expenses: prevExpenseMap[m] || 0,
      profit: (prevStripeMap[m] || 0) + (prevShopifyMap[m] || 0) - (prevExpenseMap[m] || 0),
    }));

    return NextResponse.json({ data, prevData });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
