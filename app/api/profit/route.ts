import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month'); // YYYY-MM

    // Einnahmen (Stripe)
    let revenueQuery = `
      SELECT COALESCE(SUM(amount), 0) as revenue, COUNT(*) as count
      FROM stripe_payments
      WHERE created_at >= date_trunc('month', NOW())
    `;
    if (month) {
      revenueQuery = `
        SELECT COALESCE(SUM(amount), 0) as revenue, COUNT(*) as count
        FROM stripe_payments
        WHERE created_at >= '${month}-01'::date
        AND created_at < ('${month}-01'::date + interval '1 month')
      `;
    }
    const revenueResult = await pool.query(revenueQuery);

    // Ausgaben
    let expenseQuery = `
      SELECT COALESCE(SUM(amount), 0) as expenses, COUNT(*) as count
      FROM expenses
      WHERE date >= date_trunc('month', NOW())::date
    `;
    if (month) {
      expenseQuery = `
        SELECT COALESCE(SUM(amount), 0) as expenses, COUNT(*) as count
        FROM expenses
        WHERE date >= '${month}-01'::date
        AND date < ('${month}-01'::date + interval '1 month')::date
      `;
    }
    const expenseResult = await pool.query(expenseQuery);

    // Shopify Revenue hinzufügen
    let shopifyQuery = `
      SELECT COALESCE(SUM(total_price), 0) as revenue, COUNT(*) as count
      FROM shopify_orders
      WHERE created_at >= date_trunc('month', NOW())
    `;
    if (month) {
      shopifyQuery = `
        SELECT COALESCE(SUM(total_price), 0) as revenue, COUNT(*) as count
        FROM shopify_orders
        WHERE created_at >= '${month}-01'::date
        AND created_at < ('${month}-01'::date + interval '1 month')
      `;
    }
    const shopifyResult = await pool.query(shopifyQuery);

    const revenue = (Number(revenueResult.rows[0].revenue) + Number(shopifyResult.rows[0].revenue)) / 100;
    const revenueCount = Number(revenueResult.rows[0].count) + Number(shopifyResult.rows[0].count);
    const expenses = Number(expenseResult.rows[0].expenses) / 100;
    const profit = revenue - expenses;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const mrrResult = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as mrr
      FROM stripe_payments
      WHERE created_at >= date_trunc('month', NOW()) - interval '1 month'
      AND created_at < date_trunc('month', NOW())
    `);
    const mrr = Number(mrrResult.rows[0].mrr) / 100;

    // Vormonat für Vergleich
    const prevResult = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as prev_revenue
      FROM stripe_payments
      WHERE created_at >= date_trunc('month', NOW()) - interval '1 month'
      AND created_at < date_trunc('month', NOW())
    `);
    const prevRevenue = Number(prevResult.rows[0].prev_revenue) / 100;
    const growth = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;

    return NextResponse.json({
      revenue,
      expenses,
      profit,
      margin: parseFloat(margin.toFixed(2)),
      mrr,
      growth: parseFloat(growth.toFixed(2)),
      prevRevenue,
      counts: {
        revenue: Number(revenueResult.rows[0].count),
        expenses: Number(expenseResult.rows[0].count),
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
