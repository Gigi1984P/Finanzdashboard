import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  const url = new URL(req.url);
  const monthParam = url.searchParams.get('month'); // YYYY-MM
  if (!monthParam) return NextResponse.json({ error: 'month required' }, { status: 400 });

  const [year, month] = monthParam.split('-').map(Number);
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const end = new Date(year, month, 1).toISOString().slice(0, 10);

  // Vorheriger Monat
  const prevDate = new Date(year, month - 2, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth = prevDate.getMonth() + 1;
  const prevStart = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
  const prevEnd = new Date(prevYear, prevMonth, 1).toISOString().slice(0, 10);

  // Revenue (Stripe + Shopify) aktueller Monat
  const rev = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) as rev FROM stripe_payments WHERE created_at >= $1 AND created_at < $2
  `, [start, end]);
  const shop = await pool.query(`
    SELECT COALESCE(SUM(total_price), 0) as rev FROM shopify_orders WHERE created_at >= $1 AND created_at < $2
  `, [start, end]);
  const exp = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) as exp FROM expenses WHERE date >= $1 AND date < $2
  `, [start, end]);

  // Revenue Vormonat
  const prevRev = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) as rev FROM stripe_payments WHERE created_at >= $1 AND created_at < $2
  `, [prevStart, prevEnd]);
  const prevShop = await pool.query(`
    SELECT COALESCE(SUM(total_price), 0) as rev FROM shopify_orders WHERE created_at >= $1 AND created_at < $2
  `, [prevStart, prevEnd]);
  const prevExp = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) as exp FROM expenses WHERE date >= $1 AND date < $2
  `, [prevStart, prevEnd]);

  const currentRevenue = (Number(rev.rows[0].rev) + Number(shop.rows[0].rev)) / 100;
  const currentExpenses = Number(exp.rows[0].exp) / 100;
  const prevRevenue = (Number(prevRev.rows[0].rev) + Number(prevShop.rows[0].rev)) / 100;
  const prevExpenses = Number(prevExp.rows[0].exp) / 100;

  return NextResponse.json({
    month: monthParam,
    revenue: currentRevenue,
    expenses: currentExpenses,
    profit: currentRevenue - currentExpenses,
    prev: {
      month: `${prevYear}-${String(prevMonth).padStart(2, '0')}`,
      revenue: prevRevenue,
      expenses: prevExpenses,
      profit: prevRevenue - prevExpenses,
    },
    changes: {
      revenue: prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue * 100).toFixed(1) : 0,
      expenses: prevExpenses > 0 ? ((currentExpenses - prevExpenses) / prevExpenses * 100).toFixed(1) : 0,
      profit: (currentRevenue - currentExpenses) - (prevRevenue - prevExpenses) > 0
        ? '+' + (((currentRevenue - currentExpenses) - (prevRevenue - prevExpenses)).toFixed(2))
        : ((currentRevenue - currentExpenses) - (prevRevenue - prevExpenses)).toFixed(2),
    }
  });
}
