import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { getStripeSummary, getStripeTotalSummary, syncAllStripeRevenue, getStripeAccounts } from '@/lib/stripe';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Nicht authentifiziert' }, { status: 401 });

  const decoded = verifyToken(token);
  if (!decoded) return NextResponse.json({ error: 'Token ungültig' }, { status: 401 });

  try {
    const summary = await getStripeSummary();
    const total = await getStripeTotalSummary();
    return NextResponse.json({
      accounts: summary.map(s => ({
        name: s.account_name,
        mode: s.mode,
        monthRevenue: Number(s.month_revenue) / 100,
        yearRevenue: Number(s.year_revenue) / 100,
        totalRevenue: Number(s.total_revenue) / 100,
        totalCharges: Number(s.total_charges),
        monthCharges: Number(s.month_charges),
      })),
      total: {
        monthRevenue: Number(total.month_revenue) / 100,
        yearRevenue: Number(total.year_revenue) / 100,
        totalRevenue: Number(total.total_revenue) / 100,
        totalCharges: Number(total.total_charges),
      },
    });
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
    const results = await syncAllStripeRevenue();
    return NextResponse.json({ success: true, results });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
