import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { pool } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });
  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    // Kanäle + Kampagnen zusammenfassen
    const result = await pool.query(`
      SELECT 
        c.id, c.name, c.category, c.color,
        COALESCE(SUM(cp.budget), 0) as total_budget,
        COALESCE(SUM(cp.spent), 0) as total_spent,
        COALESCE(SUM(cp.revenue_attributed), 0) as total_revenue,
        COALESCE(SUM(cp.clicks), 0) as total_clicks,
        COALESCE(SUM(cp.impressions), 0) as total_impressions,
        COALESCE(SUM(cp.conversions), 0) as total_conversions,
        COUNT(cp.id) as campaign_count
      FROM marketing_channels c
      LEFT JOIN marketing_campaigns cp ON cp.channel_id = c.id
      GROUP BY c.id, c.name, c.category, c.color
      ORDER BY c.name
    `);

    const channels = result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      color: row.color,
      budget: Number(row.total_budget),
      spent: Number(row.total_spent),
      revenue: Number(row.total_revenue),
      clicks: Number(row.total_clicks),
      impressions: Number(row.total_impressions),
      conversions: Number(row.total_conversions),
      campaign_count: Number(row.campaign_count),
      roi: row.total_spent > 0 ? Math.round((Number(row.total_revenue) - Number(row.total_spent)) / Number(row.total_spent) * 100) : 0,
      roas: row.total_spent > 0 ? Math.round(Number(row.total_revenue) / Number(row.total_spent) * 100) / 100 : 0,
      cpa: row.total_conversions > 0 ? Math.round(Number(row.total_spent) / Number(row.total_conversions) * 100) / 100 : 0,
      ctr: row.total_impressions > 0 ? Math.round(Number(row.total_clicks) / Number(row.total_impressions) * 10000) / 100 : 0,
    }));

    // Gesamtzahlen
    const totals: any = channels.reduce((acc: any, ch: any) => ({
      budget: acc.budget + ch.budget,
      spent: acc.spent + ch.spent,
      revenue: acc.revenue + ch.revenue,
      clicks: acc.clicks + ch.clicks,
      impressions: acc.impressions + ch.impressions,
      conversions: acc.conversions + ch.conversions,
    }), { budget: 0, spent: 0, revenue: 0, clicks: 0, impressions: 0, conversions: 0 });

    totals.roi = totals.spent > 0 ? Math.round((totals.revenue - totals.spent) / totals.spent * 100) : 0;
    totals.roas = totals.spent > 0 ? Math.round(totals.revenue / totals.spent * 100) / 100 : 0;
    totals.cpa = totals.conversions > 0 ? Math.round(totals.spent / totals.conversions * 100) / 100 : 0;
    totals.ctr = totals.impressions > 0 ? Math.round(totals.clicks / totals.impressions * 10000) / 100 : 0;

    return NextResponse.json({ channels, totals });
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
    const { name, category, color } = body;
    if (!name || !category) return NextResponse.json({ error: 'Name und Kategorie erforderlich' }, { status: 400 });

    const result = await pool.query(
      'INSERT INTO marketing_channels (name, category, color) VALUES ($1, $2, $3) RETURNING *',
      [name, category, color || '#3b82f6']
    );
    return NextResponse.json({ channel: result.rows[0] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
