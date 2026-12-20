'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { setTransactions(d.transactions || []); setLoading(false); });
  }, []);

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Transaktionen</h1>
      <Card>
        <CardHeader>
          <CardTitle>Historie</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-center text-muted-foreground">Noch keine Transaktionen</p>
          ) : (
            <div className="rounded-md border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Datum</th>
                    <th className="px-4 py-3 text-left font-medium">Typ</th>
                    <th className="px-4 py-3 text-left font-medium">Symbol</th>
                    <th className="px-4 py-3 text-left font-medium">Menge</th>
                    <th className="px-4 py-3 text-left font-medium">Kurs</th>
                    <th className="px-4 py-3 text-left font-medium">Gesamt</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {transactions.map((t: any) => (
                    <tr key={t.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">{t.date}</td>
                      <td className="px-4 py-3">{t.type}</td>
                      <td className="px-4 py-3">{t.symbol}</td>
                      <td className="px-4 py-3">{parseFloat(t.amount).toFixed(8)}</td>
                      <td className="px-4 py-3">{parseFloat(t.price).toFixed(2)}</td>
                      <td className="px-4 py-3">{parseFloat(t.total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
