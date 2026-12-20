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
    const channelId = searchParams.get('channel_id');

    const query = channelId
      ? `SELECT cp.*, c.name as channel_name, c.color FROM marketing_campaigns cp JOIN marketing_channels c ON cp.channel_id = c.id WHERE cp.channel_id = $1 ORDER BY cp.created_at DESC`
      : `SELECT cp.*, c.name as channel_name, c.color FROM marketing_campaigns cp JOIN marketing_channels c ON cp.channel_id = c.id ORDER BY cp.created_at DESC`;

    const params = channelId ? [channelId] : [];
    const result = await pool.query(query, params);

    const campaigns = result.rows.map((row: any) => ({
      ...row,
      roi: row.spent > 0 ? Math.round((Number(row.revenue_attributed) - Number(row.spent)) / Number(row.spent) * 100) : 0,
      roas: row.spent > 0 ? Math.round(Number(row.revenue_attributed) / Number(row.spent) * 100) / 100 : 0,
      cpa: row.conversions > 0 ? Math.round(Number(row.spent) / Number(row.conversions) * 100) / 100 : 0,
      ctr: row.impressions > 0 ? Math.round(Number(row.clicks) / Number(row.impressions) * 10000) / 100 : 0,
      budget_utilization: row.budget > 0 ? Math.round(Number(row.spent) / Number(row.budget) * 100) : 0,
    }));

    return NextResponse.json({ campaigns });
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
    const body = await req.json();
    const { channel_id, name, budget, start_date, end_date } = body;
    if (!channel_id || !name || !budget || !start_date) {
      return NextResponse.json({ error: 'channel_id, name, budget, start_date erforderlich' }, { status: 400 });
    }

    const result = await pool.query(
      `INSERT INTO marketing_campaigns (channel_id, name, budget, spent, start_date, end_date, revenue_attributed, clicks, impressions, conversions, active)
       VALUES ($1, $2, $3, 0, $4, $5, 0, 0, 0, 0, true) RETURNING *`,
      [channel_id, name, budget, start_date, end_date || null]
    );
    return NextResponse.json({ campaign: result.rows[0] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
