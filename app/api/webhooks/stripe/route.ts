import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// Stripe Webhook: events.stripe.com
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const { type, data } = payload;

    if (type === 'charge.succeeded') {
      const charge = data.object;
      const amount = charge.amount; // in Cent
      const currency = charge.currency;
      const stripeChargeId = charge.id;
      const status = charge.status;
      const paid = charge.paid;
      const createdAt = new Date(charge.created * 1000).toISOString();

      // Account-ID aus Secret Key ableiten (oder Standard-Account)
      // Da Webhook keinen Account-Context hat, nutzen wir einen Default
      const accountResult = await pool.query('SELECT id FROM stripe_accounts WHERE active = true ORDER BY id LIMIT 1');
      const accountId = accountResult.rows[0]?.id || 1;

      await pool.query(
        'INSERT INTO stripe_payments (account_id, stripe_charge_id, amount, currency, status, paid, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (stripe_charge_id) DO NOTHING',
        [accountId, stripeChargeId, amount, currency, status, paid, createdAt]
      );
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error('Stripe webhook error:', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Für Stripe Webhook Signatur-Prüfung (optional, wenn Secret gesetzt)
export async function GET(req: NextRequest) {
  return NextResponse.json({ status: 'Stripe webhook endpoint active' });
}
