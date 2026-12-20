import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    // Letzte 12 Monate pro Account
    const result = await pool.query(`
      SELECT
        sa.name as account_name,
        sa.mode,
        date_trunc('month', sp.created_at) as month,
        COALESCE(SUM(sp.amount), 0) as revenue,
        COUNT(*) as charges
      FROM stripe_accounts sa
      LEFT JOIN stripe_payments sp ON sa.id = sp.account_id
      WHERE sa.active = true
        AND (sp.created_at IS NULL OR sp.created_at >= date_trunc('month', NOW()) - interval '11 months')
      GROUP BY sa.name, sa.mode, date_trunc('month', sp.created_at)
      ORDER BY month DESC
    `);

    // Summiert über alle Accounts
    const totalResult = await pool.query(`
      SELECT
        date_trunc('month', created_at) as month,
        COALESCE(SUM(amount), 0) as revenue,
        COUNT(*) as charges
      FROM stripe_payments
      WHERE created_at >= date_trunc('month', NOW()) - interval '11 months'
      GROUP BY date_trunc('month', created_at)
      ORDER BY month DESC
    `);

    return NextResponse.json({
      monthlyByAccount: result.rows.map(r => ({
        account: r.account_name,
        mode: r.mode,
        month: r.month ? new Date(r.month).toISOString().slice(0, 7) : null,
        revenue: Number(r.revenue) / 100,
        charges: Number(r.charges),
      })),
      monthlyTotal: totalResult.rows.map(r => ({
        month: new Date(r.month).toISOString().slice(0, 7),
        revenue: Number(r.revenue) / 100,
        charges: Number(r.charges),
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
