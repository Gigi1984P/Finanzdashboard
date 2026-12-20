'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, X, Download } from 'lucide-react';

interface Expense {
  id: number; account_name: string; description: string; amount: number;
  category: string; date: string; created_at: string;
}

const categories = ['sonstiges', 'hosting', 'software', 'marketing', 'personal', 'steuern'];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein', date: new Date().toISOString().slice(0, 10) });

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const fetchExpenses = async () => {
    if (!token) return;
    const res = await fetch('/api/expenses', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setExpenses(data.expenses || []);
    setLoading(false);
  };

  useEffect(() => { fetchExpenses(); }, [token]);

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form),
    });
    setShowAdd(false);
    setForm({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein', date: new Date().toISOString().slice(0, 10) });
    fetchExpenses();
  };

  const deleteExpense = async (id: number) => {
    if (!confirm('Löschen?')) return;
    if (!token) return;
    await fetch(`/api/expenses/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchExpenses();
  };

  const exportCSV = () => {
    const lines = ['ID,Account,Beschreibung,Betrag,Kategorie,Datum'];
    expenses.forEach(e => lines.push(`${e.id},"${e.account_name}","${e.description}",${e.amount.toFixed(2)},${e.category},${e.date}`));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ausgaben-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
  };

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ausgaben</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1"><Download className="h-3 w-3" /> CSV</Button>
          <Button size="sm" onClick={() => setShowAdd(!showAdd)} className="gap-1"><Plus className="h-3 w-3" /> Neue</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Gesamt</CardTitle></CardHeader>
        <CardContent><div className="text-3xl font-bold">€ {total.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent>
      </Card>

      {showAdd && (
        <Card>
          <CardHeader><CardTitle>Neue Ausgabe</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addExpense} className="grid gap-3 md:grid-cols-6">
              <div className="space-y-1 md:col-span-2"><Label className="text-xs">Beschreibung</Label><Input value={form.description} onChange={e => setForm({...form, description: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Betrag</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Kategorie</Label>
                <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">{categories.map(c => <option key={c} value={c}>{c}</option>)}</select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Account</Label><Input value={form.account_name} onChange={e => setForm({...form, account_name: e.target.value})} /></div>
              <div className="space-y-1"><Label className="text-xs">Datum</Label><Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></div>
              <div className="flex items-end gap-2">
                <Button type="submit" size="sm">Speichern</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAdd(false)}><X className="h-3 w-3" /></Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Ausgabenliste ({expenses.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead className="border-b bg-muted/50"><tr><th className="px-3 py-2 text-left">Datum</th><th className="px-3 py-2 text-left">Beschreibung</th><th className="px-3 py-2 text-left">Kategorie</th><th className="px-3 py-2 text-right">Betrag</th><th className="px-3 py-2 text-right">Aktion</th></tr></thead>
              <tbody className="divide-y">
                {expenses.map(e => (
                  <tr key={e.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 text-muted-foreground">{new Date(e.date).toLocaleDateString('de-DE')}</td>
                    <td className="px-3 py-2">{e.description}</td>
                    <td className="px-3 py-2"><Badge variant="outline" className="text-xs">{e.category}</Badge></td>
                    <td className="px-3 py-2 text-right font-medium">€ {e.amount.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right"><Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteExpense(e.id)}><Trash2 className="h-3 w-3" /></Button></td>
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
