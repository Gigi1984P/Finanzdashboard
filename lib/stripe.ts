import Stripe from 'stripe';
import { pool } from './db';

export interface StripeAccount {
  id: number;
  name: string;
  secret_key: string;
  mode: 'live' | 'test';
  active: boolean;
}

export async function getStripeAccounts(): Promise<StripeAccount[]> {
  const result = await pool.query('SELECT * FROM stripe_accounts WHERE active = true ORDER BY name');
  return result.rows;
}

export async function syncAllStripeRevenue() {
  const accounts = await getStripeAccounts();
  const results = [];

  for (const account of accounts) {
    try {
      const stripe = new Stripe(account.secret_key, { apiVersion: '2024-12-18.acacia' as any });
      const { totalRevenue, chargeCount } = await syncAccountRevenue(stripe, account);
      results.push({
        account: account.name,
        mode: account.mode,
        totalRevenue,
        chargeCount,
        success: true,
      });
    } catch (err: any) {
      results.push({
        account: account.name,
        mode: account.mode,
        error: err.message,
        success: false,
      });
    }
  }

  return results;
}

async function syncAccountRevenue(stripe: Stripe, account: StripeAccount) {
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
      if (charge.status === 'succeeded' || charge.paid) {
        await pool.query(
          `INSERT INTO stripe_payments (stripe_id, amount, currency, status, customer_email, created_at, metadata, account_id, account_name)
           VALUES ($1, $2, $3, $4, $5, to_timestamp($6), $7, $8, $9)
           ON CONFLICT (stripe_id) DO NOTHING`,
          [
            charge.id,
            charge.amount,
            charge.currency,
            charge.status,
            charge.billing_details?.email || charge.receipt_email || null,
            charge.created,
            JSON.stringify(charge.metadata || {}),
            account.id,
            account.name,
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
  // Alle aktiven Accounts + Payment-Summaries
  const result = await pool.query(`
    SELECT
      sa.name as account_name,
      sa.mode,
      COALESCE(sp.month_revenue, 0) as month_revenue,
      COALESCE(sp.year_revenue, 0) as year_revenue,
      COALESCE(sp.total_revenue, 0) as total_revenue,
      COALESCE(sp.total_charges, 0) as total_charges,
      COALESCE(sp.month_charges, 0) as month_charges
    FROM stripe_accounts sa
    LEFT JOIN (
      SELECT
        account_id,
        SUM(CASE WHEN created_at >= date_trunc('month', NOW()) THEN amount ELSE 0 END) as month_revenue,
        SUM(CASE WHEN created_at >= date_trunc('year', NOW()) THEN amount ELSE 0 END) as year_revenue,
        SUM(amount) as total_revenue,
        COUNT(*) as total_charges,
        COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW())) as month_charges
      FROM stripe_payments
      GROUP BY account_id
    ) sp ON sa.id = sp.account_id
    WHERE sa.active = true
    ORDER BY total_revenue DESC
  `);
  return result.rows;
}

export async function getStripeTotalSummary() {
  const result = await pool.query(`
    SELECT
      COALESCE(SUM(CASE WHEN created_at >= date_trunc('month', NOW()) THEN amount ELSE 0 END), 0) as month_revenue,
      COALESCE(SUM(CASE WHEN created_at >= date_trunc('year', NOW()) THEN amount ELSE 0 END), 0) as year_revenue,
      COALESCE(SUM(amount), 0) as total_revenue,
      COUNT(*) as total_charges
    FROM stripe_payments
  `);
  return result.rows[0];
}
