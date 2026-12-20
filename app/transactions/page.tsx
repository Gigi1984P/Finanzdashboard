'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Charge {
  id: number; stripe_charge_id: string; account_name: string; amount: number;
  currency: string; status: string; customer_email: string; description: string;
  paid: boolean; refunded: boolean; created_at: string;
}

export default function TransactionsPage() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const limit = 50;

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const fetchCharges = async () => {
    if (!token) return;
    const res = await fetch(`/api/transactions?limit=${limit}&offset=${offset}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setCharges(data.charges || []);
    setTotal(data.total || 0);
    setLoading(false);
  };

  useEffect(() => { fetchCharges(); }, [token, offset]);

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Transaktionen</h1>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{total} Transaktionen total</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground py-2">{offset + 1}–{Math.min(offset + limit, total)} von {total}</span>
            <Button variant="outline" size="sm" disabled={offset + limit >= total} onClick={() => setOffset(offset + limit)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="border-b bg-muted/50"><tr>
                <th className="px-3 py-2 text-left">Charge ID</th>
                <th className="px-3 py-2 text-left">Account</th>
                <th className="px-3 py-2 text-right">Betrag</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-left">Kunde</th>
                <th className="px-3 py-2 text-left">Datum</th>
              </tr></thead>
              <tbody className="divide-y">
                {charges.map(c => (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 font-mono text-xs">{c.stripe_charge_id.slice(-12)}</td>
                    <td className="px-3 py-2">{c.account_name}</td>
                    <td className="px-3 py-2 text-right">€ {c.amount.toLocaleString('de-DE', { minimumFractionDigits: 2 })} {c.currency.toUpperCase()}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        <Badge variant={c.paid ? 'default' : 'secondary'} className="text-xs">{c.status}</Badge>
                        {c.refunded && <Badge variant="outline" className="text-xs">refunded</Badge>}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{c.customer_email || '-'}</td>
                    <td className="px-3 py-2 text-muted-foreground">{c.created_at ? new Date(c.created_at).toLocaleDateString('de-DE') : '-'}</td>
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
