import { NextRequest, NextResponse } from 'next/server';
import { syncAllStripeRevenue } from '@/lib/stripe';

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization');
  const secret = process.env.CRON_SECRET;

  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const results = await syncAllStripeRevenue();
    return NextResponse.json({ success: true, syncedAt: new Date().toISOString(), results });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
