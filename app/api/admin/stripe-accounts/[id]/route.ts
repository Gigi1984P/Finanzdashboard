import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });
  if (decoded.role !== 'admin') return NextResponse.json({ error: 'Zugriff verweigert' }, { status: 403 });

  const { id } = await params;
  try {
    const { name, secret_key, mode, active } = await req.json();
    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name); }
    if (secret_key !== undefined) { fields.push(`secret_key = $${idx++}`); values.push(secret_key); }
    if (mode !== undefined) { fields.push(`mode = $${idx++}`); values.push(mode); }
    if (active !== undefined) { fields.push(`active = $${idx++}`); values.push(active); }

    if (fields.length === 0) return NextResponse.json({ error: 'Keine Felder zum Aktualisieren' }, { status: 400 });
    values.push(id);

    const result = await pool.query(
      `UPDATE stripe_accounts SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id, name, mode, active`,
      values
    );
    return NextResponse.json({ success: true, account: result.rows[0] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });
  if (decoded.role !== 'admin') return NextResponse.json({ error: 'Zugriff verweigert' }, { status: 403 });

  const { id } = await params;
  try {
    await pool.query('DELETE FROM stripe_accounts WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
