'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface StripeAccount {
  name: string;
  monthRevenue: number;
  yearRevenue: number;
  totalRevenue: number;
  totalCharges: number;
  monthCharges: number;
}

interface StripeData {
  accounts: StripeAccount[];
  total: {
    monthRevenue: number;
    yearRevenue: number;
    totalRevenue: number;
    totalCharges: number;
  };
  error?: string;
}

export default function DashboardPage() {
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [stripeData, setStripeData] = useState<StripeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { setLoading(false); return; }

    (async () => {
      const [res1, res2] = await Promise.all([
        fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/stripe', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);
      const d = await res1.json();
      const stripe = res2 ? await res2.json() : null;
      setPortfolios(d.portfolios || []);
      setStripeData(stripe);
      setLoading(false);
    })();
  }, []);

  const total = portfolios.reduce((s, p) => s + parseFloat(p.amount) * parseFloat(p.current_price), 0);

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Portfolio KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gesamtwert</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€ {total.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Depots</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{portfolios.length}</div>
          </CardContent>
        </Card>

        {/* Stripe KPIs — pro Account */}
        {stripeData && !stripeData.error && stripeData.accounts?.map((acc) => (
          <Card key={acc.name}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{acc.name} Einnahmen</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">€ {(acc.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs text-muted-foreground mt-1">{acc.totalCharges} Transaktionen</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Stripe Gesamt */}
      {stripeData && !stripeData.error && stripeData.total && (
        <Card>
          <CardHeader>
            <CardTitle>Stripe Einnahmen — Alle Konten</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Gesamt</p>
                <p className="text-2xl font-bold">€ {(stripeData.total.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Dieser Monat</p>
                <p className="text-2xl font-bold">€ {(stripeData.total.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Dieses Jahr</p>
                <p className="text-2xl font-bold">€ {(stripeData.total.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Transaktionen</p>
                <p className="text-2xl font-bold">{stripeData.total.totalCharges || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Account Detail-Tabelle */}
      {stripeData && !stripeData.error && stripeData.accounts?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Stripe Accounts — Detail</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Account</th>
                    <th className="px-4 py-3 text-right font-medium">Gesamt</th>
                    <th className="px-4 py-3 text-right font-medium">Monat</th>
                    <th className="px-4 py-3 text-right font-medium">Jahr</th>
                    <th className="px-4 py-3 text-right font-medium">Transaktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {stripeData.accounts.map(acc => (
                    <tr key={acc.name} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{acc.name}</td>
                      <td className="px-4 py-3 text-right">€ {(acc.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-right">€ {(acc.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-right">€ {(acc.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-right">{acc.totalCharges || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Portfolios</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Symbol</th>
                  <th className="px-4 py-3 text-left font-medium">Menge</th>
                  <th className="px-4 py-3 text-left font-medium">Ø Kauf</th>
                  <th className="px-4 py-3 text-left font-medium">Aktuell</th>
                  <th className="px-4 py-3 text-left font-medium">Wert</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {portfolios.map(p => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">{p.name}</td>
                    <td className="px-4 py-3">{p.symbol}</td>
                    <td className="px-4 py-3">{parseFloat(p.amount).toFixed(8)}</td>
                    <td className="px-4 py-3">{parseFloat(p.avg_price).toFixed(2)} {p.currency}</td>
                    <td className="px-4 py-3">{parseFloat(p.current_price).toFixed(2)} {p.currency}</td>
                    <td className="px-4 py-3">{(parseFloat(p.amount) * parseFloat(p.current_price)).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
