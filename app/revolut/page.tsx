'use client';

import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUp, Download } from 'lucide-react';

export default function RevolutPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const load = async () => {
    if (!token) return;
    const res = await fetch('/api/revolut', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setTransactions(data.transactions || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [token]);

  const handleFile = async (file: File) => {
    if (!token) return;
    const text = await file.text();
    const lines = text.split('\n').filter((l: string) => l.trim());
    const headers = lines[0].split(',').map((h: string) => h.trim().toLowerCase().replace(/"/g, ''));

    const rows = lines.slice(1).map((line: string) => {
      const cols = line.split(',');
      const obj: any = {};
      headers.forEach((h: string, i: number) => obj[h] = cols[i]?.trim().replace(/"/g, ''));
      return obj;
    }).filter((r: any) => r.completed_at || r.date);

    let added = 0;
    for (const row of rows) {
      const res = await fetch('/api/revolut', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          completed_at: row.completed_at || row.date,
          description: row.description || row['payment reference'] || 'Revolut',
          amount: parseFloat(row.amount || 0),
          fee: parseFloat(row.fee || 0),
          currency: row.currency || 'EUR',
          state: row.state || row.status || 'completed',
          balance: parseFloat(row.balance || 0),
        }),
      });
      if (res.ok) added++;
    }

    await load();
    alert(`${added} Revolut-Transaktionen importiert`);
  };

  const exportCSV = () => {
    const lines = ['Datum,Beschreibung,Betrag,Gebühr,Währung,Status'];
    transactions.forEach((t: any) => lines.push(`${t.completed_at},"${t.description}",${t.amount},${t.fee},${t.currency},${t.state}`));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `revolut-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
  };

  const onDrag = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type === 'dragenter' || e.type === 'dragover'); };
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Revolut Bank-Feed</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1"><Download className="h-3 w-3" />Export</Button>
        </div>
      </div>

      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/30'}`}
        onDragEnter={onDrag} onDragLeave={onDrag} onDragOver={onDrag} onDrop={onDrop}
      >
        <div className="flex flex-col items-center gap-2">
          <FileUp className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Revolut CSV hierher ziehen</p>
          <p className="text-xs text-muted-foreground">Export: Revolut App → Kontoauszüge → CSV</p>
        </div>
      </div>

      {loading ? <div className="text-muted-foreground">Laden...</div> : (
        <Card>
          <CardHeader><CardTitle>Revolut Transaktionen ({transactions.length})</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50"><tr><th className="px-3 py-2 text-left">Datum</th><th className="px-3 py-2 text-left">Beschreibung</th><th className="px-3 py-2 text-right">Betrag</th><th className="px-3 py-2 text-right">Balance</th></tr></thead>
                <tbody className="divide-y">
                  {transactions.map((t: any) => (
                    <tr key={t.id} className="hover:bg-muted/30">
                      <td className="px-3 py-2 text-muted-foreground">{new Date(t.completed_at).toLocaleDateString('de-DE')}</td>
                      <td className="px-3 py-2">{t.description}</td>
                      <td className={`px-3 py-2 text-right font-medium ${Number(t.amount) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {Number(t.amount) >= 0 ? '+' : ''}€ {Math.abs(Number(t.amount)).toLocaleString('de-DE', {minimumFractionDigits:2})}
                      </td>
                      <td className="px-3 py-2 text-right">€ {Number(t.balance).toLocaleString('de-DE', {minimumFractionDigits:2})}</td>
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
