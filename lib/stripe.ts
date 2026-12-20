import Stripe from 'stripe';
import { pool } from './db';

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-12-18.acacia' as any })
  : null;

export { stripe, pool };

export async function syncStripeRevenue() {
  if (!stripe) throw new Error('Stripe nicht konfiguriert');

  let total = 0;
  let count = 0;
  let hasMore = true;
  let startingAfter: string | undefined;

  while (hasMore) {
    const charges = await stripe.charges.list({
      limit: 100,
      starting_after: startingAfter,
    });

    for (const charge of charges.data) {
      if (charge.status === 'succeeded') {
        await pool.query(
          `INSERT INTO stripe_payments (stripe_id, amount, currency, status, customer_email, created_at, metadata)
           VALUES ($1, $2, $3, $4, $5, to_timestamp($6), $7)
           ON CONFLICT (stripe_id) DO NOTHING`,
          [
            charge.id,
            charge.amount,
            charge.currency,
            charge.status,
            charge.billing_details?.email || charge.receipt_email || null,
            charge.created,
            JSON.stringify(charge.metadata || {}),
          ]
        );
        total += charge.amount;
        count++;
      }
      startingAfter = charge.id;
    }

    hasMore = charges.has_more;
  }

  return { totalRevenue: total, chargeCount: count };
}

export async function getStripeSummary() {
  const result = await pool.query(`
    SELECT
      COALESCE(SUM(CASE WHEN created_at >= date_trunc('month', NOW()) THEN amount ELSE 0 END), 0) as month_revenue,
      COALESCE(SUM(CASE WHEN created_at >= date_trunc('year', NOW()) THEN amount ELSE 0 END), 0) as year_revenue,
      COALESCE(SUM(amount), 0) as total_revenue,
      COUNT(*) FILTER (WHERE status = 'succeeded') as total_charges,
      COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW())) as month_charges
    FROM stripe_payments
  `);
  return result.rows[0];
}
