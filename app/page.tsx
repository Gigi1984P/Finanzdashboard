'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface StripeAccount {
  name: string;
  mode: string;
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
  const [stripeData, setStripeData] = useState<StripeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { setLoading(false); return; }

    (async () => {
      const res = await fetch('/api/stripe', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
      const stripe = res ? await res.json() : null;
      setStripeData(stripe);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
      </div>

      {/* Stripe Gesamt-KPIs */}
      {stripeData && !stripeData.error && stripeData.total && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Gesamteinnahmen</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">€ {(stripeData.total.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Dieser Monat</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">€ {(stripeData.total.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Dieses Jahr</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">€ {(stripeData.total.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Transaktionen</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stripeData.total.totalCharges || 0}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Accounts — pro Account */}
      {stripeData && !stripeData.error && stripeData.accounts && stripeData.accounts.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {stripeData.accounts.map(acc => (
            <Card key={acc.name}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">{acc.name}</CardTitle>
                  <Badge variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-xs">
                    {acc.mode === 'live' ? 'LIVE' : 'TEST'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Gesamt</span>
                  <span className="font-bold">€ {(acc.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Monat</span>
                  <span>€ {(acc.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Jahr</span>
                  <span>€ {(acc.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Transaktionen</span>
                  <span>{acc.totalCharges || 0}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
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
                    <th className="px-4 py-3 text-left font-medium">Modus</th>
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
                      <td className="px-4 py-3">
                        <Badge variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-xs">
                          {acc.mode === 'live' ? 'LIVE' : 'TEST'}
                        </Badge>
                      </td>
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
    </div>
  );
}
