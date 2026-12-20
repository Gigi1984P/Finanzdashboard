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
    const accountId = searchParams.get('account');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    let query = 'SELECT scd.*, sa.name as account_name FROM stripe_charges_detail scd JOIN stripe_accounts sa ON scd.stripe_account_id = sa.id';
    let countQuery = 'SELECT COUNT(*) FROM stripe_charges_detail scd JOIN stripe_accounts sa ON scd.stripe_account_id = sa.id';
    const values: any[] = [];
    const countValues: any[] = [];

    if (accountId) {
      query += ' WHERE scd.stripe_account_id = $1';
      countQuery += ' WHERE scd.stripe_account_id = $1';
      values.push(parseInt(accountId));
      countValues.push(parseInt(accountId));
    }

    query += ' ORDER BY scd.created_at DESC LIMIT $' + (values.length + 1) + ' OFFSET $' + (values.length + 2);
    values.push(limit, offset);

    const [result, countResult] = await Promise.all([
      pool.query(query, values),
      pool.query(countQuery, countValues),
    ]);

    return NextResponse.json({
      charges: result.rows.map(r => ({ ...r, amount: Number(r.amount) / 100 })),
      total: parseInt(countResult.rows[0].count),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
