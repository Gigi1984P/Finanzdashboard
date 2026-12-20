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
    const year = searchParams.get('year') || new Date().getFullYear();
    const result = await pool.query('SELECT * FROM goals WHERE year = $1 ORDER BY type DESC, quarter ASC, month ASC', [year]);
    return NextResponse.json({ goals: result.rows });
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
    const { type, year, quarter, month, target_amount, description } = await req.json();
    const result = await pool.query(
      `INSERT INTO goals (type, year, quarter, month, target_amount, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (type, year, quarter, month) DO UPDATE SET target_amount = $5, description = $6, current_amount = 0
       RETURNING *`,
      [type, year, quarter || null, month || null, Math.round(target_amount * 100), description]
    );
    return NextResponse.json({ goal: { ...result.rows[0], target_amount: Number(result.rows[0].target_amount) / 100, current_amount: Number(result.rows[0].current_amount) / 100 } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    await pool.query('DELETE FROM goals WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
