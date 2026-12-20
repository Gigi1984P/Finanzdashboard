import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    // Monthly export data
    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month') || new Date().toISOString().slice(0, 7);

    const revenueResult = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as revenue, COUNT(*) as count
      FROM stripe_payments
      WHERE created_at >= $1::date AND created_at < ($1::date + interval '1 month')
    `, [month + '-01']);

    const expenseResult = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as expenses, COUNT(*) as count
      FROM expenses
      WHERE date >= $1::date AND date < ($1::date + interval '1 month')::date
    `, [month + '-01']);

    const byAccountResult = await pool.query(`
      SELECT sa.name, COALESCE(SUM(sp.amount), 0) as revenue
      FROM stripe_accounts sa
      LEFT JOIN stripe_payments sp ON sa.id = sp.account_id
        AND sp.created_at >= $1::date AND sp.created_at < ($1::date + interval '1 month')
      GROUP BY sa.name
    `, [month + '-01']);

    const revenue = Number(revenueResult.rows[0].revenue) / 100;
    const expenses = Number(expenseResult.rows[0].expenses) / 100;

    const data = {
      month,
      revenue,
      expenses,
      profit: revenue - expenses,
      transactionCount: Number(revenueResult.rows[0].count),
      expenseCount: Number(expenseResult.rows[0].count),
      byAccount: byAccountResult.rows.map(r => ({ name: r.name, revenue: Number(r.revenue) / 100 })),
    };

    const format = searchParams.get('format') || 'json';

    if (format === 'csv') {
      const lines = [
        'Monat,Einnahmen,Ausgaben,Profit,Transaktionen',
        `${month},${revenue.toFixed(2)},${expenses.toFixed(2)},${(revenue - expenses).toFixed(2)},${data.transactionCount}`,
        '',
        'Account,Einnahmen',
        ...data.byAccount.map(a => `${a.name},${a.revenue.toFixed(2)}`),
      ];
      return new NextResponse(lines.join('\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="finanzreport-${month}.csv"`,
        },
      });
    }

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
