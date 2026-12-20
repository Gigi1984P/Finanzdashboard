import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const result = await pool.query('SELECT * FROM revolut_transactions ORDER BY completed_at DESC LIMIT 200');
    return NextResponse.json({ transactions: result.rows });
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
    const { completed_at, description, amount, fee, currency, state, balance } = await req.json();
    const result = await pool.query(
      'INSERT INTO revolut_transactions (completed_at, description, amount, fee, currency, state, balance) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [completed_at, description, amount, fee || 0, currency || 'EUR', state || 'completed', balance || 0]
    );
    return NextResponse.json({ success: true, transaction: result.rows[0] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
