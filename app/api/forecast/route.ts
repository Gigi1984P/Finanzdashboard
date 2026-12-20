import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

// Einfache lineare Regression: y = a + bx
function linearRegression(data: { x: number; y: number }[]) {
  const n = data.length;
  const sumX = data.reduce((s, d) => s + d.x, 0);
  const sumY = data.reduce((s, d) => s + d.y, 0);
  const sumXY = data.reduce((s, d) => s + d.x * d.y, 0);
  const sumX2 = data.reduce((s, d) => s + d.x * d.x, 0);

  const b = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const a = (sumY - b * sumX) / n;

  return { a, b };
}

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    // Letzte 12 Monate Revenue (Stripe + Shopify)
    const result = await pool.query(`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', NOW()) - interval '11 months',
          date_trunc('month', NOW()),
          interval '1 month'
        ) as month
      )
      SELECT 
        to_char(m.month, 'YYYY-MM') as month,
        COALESCE(SUM(sp.amount), 0) / 100.0 as stripe_revenue,
        COALESCE(SUM(so.total_price), 0) as shopify_revenue
      FROM months m
      LEFT JOIN stripe_payments sp ON date_trunc('month', sp.created_at) = m.month
      LEFT JOIN shopify_orders so ON date_trunc('month', so.created_at) = m.month
      GROUP BY m.month
      ORDER BY m.month
    `);

    const data = result.rows;
    
    if (data.length < 3) {
      return NextResponse.json({ forecast: [] });
    }

    // Total Revenue pro Monat
    const monthlyRevenue = data.map((row: any, i: number) => ({
      x: i,
      y: Number(row.stripe_revenue || 0) + Number(row.shopify_revenue || 0),
      month: row.month,
    }));

    const { a, b } = linearRegression(monthlyRevenue);

    // Forecast für nächste 3 Monate
    const forecast = [];
    for (let i = 1; i <= 3; i++) {
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + i);
      const predicted = Math.max(0, a + b * (monthlyRevenue.length + i - 1));
      forecast.push({
        month: nextMonth.toISOString().slice(0, 7),
        predicted: Math.round(predicted * 100) / 100,
        trend: b > 0 ? 'steigend' : b < 0 ? 'fallend' : 'stabil',
      });
    }

    // Confidence (R² approx)
    const yMean = monthlyRevenue.reduce((s, d) => s + d.y, 0) / monthlyRevenue.length;
    const ssTotal = monthlyRevenue.reduce((s, d) => s + Math.pow(d.y - yMean, 2), 0);
    const ssRes = monthlyRevenue.reduce((s, d, i) => {
      const predicted = a + b * i;
      return s + Math.pow(d.y - predicted, 2);
    }, 0);
    const r2 = ssTotal > 0 ? 1 - ssRes / ssTotal : 0;

    return NextResponse.json({
      forecast,
      historical: monthlyRevenue,
      confidence: Math.round(r2 * 100),
      slope: Math.round(b * 100) / 100,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
