import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });
  if (decoded.role !== 'admin') return NextResponse.json({ error: 'Zugriff verweigert' }, { status: 403 });

  try {
    const result = await pool.query('SELECT id, name, mode, active, created_at FROM stripe_accounts ORDER BY id');
    return NextResponse.json({ accounts: result.rows });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });
  if (decoded.role !== 'admin') return NextResponse.json({ error: 'Zugriff verweigert' }, { status: 403 });

  try {
    const { name, secret_key, mode } = await req.json();
    const result = await pool.query(
      'INSERT INTO stripe_accounts (name, secret_key, mode) VALUES ($1, $2, $3) RETURNING id, name, mode, active, created_at',
      [name, secret_key, mode || 'test']
    );
    return NextResponse.json({ success: true, account: result.rows[0] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
