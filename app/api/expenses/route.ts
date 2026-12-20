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
    const account = searchParams.get('account');
    const limit = parseInt(searchParams.get('limit') || '100');

    let query = 'SELECT * FROM expenses ORDER BY date DESC, id DESC';
    const values: any[] = [];
    if (account) {
      query = 'SELECT * FROM expenses WHERE account_name = $1 ORDER BY date DESC, id DESC LIMIT $2';
      values.push(account, limit);
    } else {
      query += ` LIMIT ${limit}`;
    }

    const result = await pool.query(query, values);
    return NextResponse.json({ expenses: result.rows.map(r => ({ ...r, amount: Number(r.amount) / 100 })) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const { account_name, description, amount, category, date } = await req.json();
    const amountCents = Math.round(parseFloat(amount) * 100);
    const result = await pool.query(
      'INSERT INTO expenses (account_name, description, amount, category, date) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [account_name || 'allgemein', description, amountCents, category || 'sonstiges', date || new Date().toISOString().slice(0, 10)]
    );
    return NextResponse.json({ success: true, expense: { ...result.rows[0], amount: Number(result.rows[0].amount) / 100 } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
