'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Target, TrendingUp, TrendingDown, X } from 'lucide-react';

interface Budget {
  id: number; month: number; year: number;
  revenue_goal: number; expense_limit: number;
  current_revenue?: number; current_expenses?: number;
}

export default function BudgetPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), revenue_goal: '', expense_limit: '' });
  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const load = async () => {
    if (!token) return;
    const res = await fetch('/api/budgets', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setBudgets(data.budgets || []);
  };

  useEffect(() => { load(); }, [token]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form),
    });
    setShowAdd(false);
    setForm({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), revenue_goal: '', expense_limit: '' });
    load();
  };

  const deleteBudget = async (id: number) => {
    if (!token) return;
    await fetch(`/api/budgets?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    load();
  };

  const monthNames = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Budget & Ziele</h1>
        <Button size="sm" onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Abbrechen' : 'Neues Ziel'}</Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader><CardTitle>Monatsziel setzen</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={save} className="grid gap-3 md:grid-cols-5">
              <div className="space-y-1"><Label className="text-xs">Monat</Label>
                <select value={form.month} onChange={e => setForm({...form, month: Number(e.target.value)})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  {monthNames.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Jahr</Label><Input type="number" value={form.year} onChange={e => setForm({...form, year: Number(e.target.value)})} /></div>
              <div className="space-y-1"><Label className="text-xs">Einnahmen-Ziel (€)</Label><Input type="number" step="0.01" value={form.revenue_goal} onChange={e => setForm({...form, revenue_goal: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Ausgaben-Limit (€)</Label><Input type="number" step="0.01" value={form.expense_limit} onChange={e => setForm({...form, expense_limit: e.target.value})} required /></div>
              <div className="flex items-end gap-2"><Button type="submit" size="sm">Speichern</Button><Button type="button" variant="ghost" size="sm" onClick={() => setShowAdd(false)}><X className="h-3 w-3" /></Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {budgets.map(b => {
          const revPct = Math.min(100, Math.round((b.current_revenue || 0) / (b.revenue_goal || 1) * 100));
          const expPct = Math.min(100, Math.round((b.current_expenses || 0) / (b.expense_limit || 1) * 100));
          return (
            <Card key={b.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{monthNames[b.month-1]} {b.year}</CardTitle>
                  <Button variant="ghost" size="sm" className="text-destructive h-6 w-6 p-0" onClick={() => deleteBudget(b.id)}><X className="h-3 w-3" /></Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3 text-green-500" />Einnahmen</span>
                    <span>€ {(b.current_revenue || 0).toLocaleString('de-DE', {minimumFractionDigits:2})} / € {b.revenue_goal.toLocaleString('de-DE', {minimumFractionDigits:2})}</span>
                  </div>
                  <Progress value={revPct} className="h-2" />
                  <p className={`text-xs ${revPct >= 100 ? 'text-green-500' : 'text-muted-foreground'}`}>{revPct}% erreicht</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1"><TrendingDown className="h-3 w-3 text-red-500" />Ausgaben</span>
                    <span>€ {(b.current_expenses || 0).toLocaleString('de-DE', {minimumFractionDigits:2})} / € {b.expense_limit.toLocaleString('de-DE', {minimumFractionDigits:2})}</span>
                  </div>
                  <Progress value={expPct} className="h-2" />
                  <p className={`text-xs ${expPct >= 100 ? 'text-red-500' : 'text-muted-foreground'}`}>{expPct}% verbraucht</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
