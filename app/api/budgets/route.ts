import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const result = await pool.query('SELECT * FROM budgets ORDER BY year DESC, month DESC');
    return NextResponse.json({ budgets: result.rows });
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
    const { month, year, revenue_goal, expense_limit } = await req.json();
    const result = await pool.query(
      `INSERT INTO budgets (month, year, revenue_goal, expense_limit)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (month, year) DO UPDATE SET revenue_goal = $3, expense_limit = $4
       RETURNING *`,
      [month, year, Math.round(revenue_goal * 100), Math.round(expense_limit * 100)]
    );
    return NextResponse.json({ budget: { ...result.rows[0], revenue_goal: Number(result.rows[0].revenue_goal) / 100, expense_limit: Number(result.rows[0].expense_limit) / 100 } });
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
    await pool.query('DELETE FROM budgets WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
