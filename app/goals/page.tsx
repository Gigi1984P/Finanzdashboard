'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Target, Trophy, TrendingUp, Plus, X } from 'lucide-react';

interface Goal {
  id: number;
  type: string;
  year: number;
  quarter: number | null;
  month: number | null;
  target_amount: number;
  current_amount: number;
  description: string;
  active: boolean;
}

const monthNames = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ type: 'yearly', target_amount: '', description: '', quarter: '', month: '' });
  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const load = async () => {
    if (!token) return;
    const res = await fetch(`/api/goals?year=${year}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setGoals(data.goals || []);
  };

  useEffect(() => { load(); }, [token, year]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const payload: any = { type: form.type, year, target_amount: parseFloat(form.target_amount), description: form.description };
    if (form.type === 'quarterly') payload.quarter = parseInt(form.quarter);
    if (form.type === 'monthly') payload.month = parseInt(form.month);
    await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    setShowAdd(false);
    setForm({ type: 'yearly', target_amount: '', description: '', quarter: '', month: '' });
    load();
  };

  const deleteGoal = async (id: number) => {
    if (!token) return;
    await fetch(`/api/goals?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    load();
  };

  const yearly = goals.filter(g => g.type === 'yearly');
  const quarterly = goals.filter(g => g.type === 'quarterly');
  const monthly = goals.filter(g => g.type === 'monthly');

  const GoalCard = ({ goal }: { goal: Goal }) => {
    const pct = Math.min(100, Math.round((goal.current_amount || 0) / (goal.target_amount || 1) * 100));
    const label = goal.type === 'yearly' ? `${goal.year}` :
      goal.type === 'quarterly' ? `Q${goal.quarter} ${goal.year}` :
      `${monthNames[(goal.month || 1) - 1]} ${goal.year}`;
    return (
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className={`h-4 w-4 ${pct >= 100 ? 'text-yellow-500' : 'text-muted-foreground'}`} />
              <CardTitle className="text-lg">{label}</CardTitle>
            </div>
            <Button variant="ghost" size="sm" className="text-destructive h-6 w-6 p-0" onClick={() => deleteGoal(goal.id)}><X className="h-3 w-3" /></Button>
          </div>
          <p className="text-xs text-muted-foreground">{goal.description}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-end justify-between">
            <span className="text-2xl font-bold">€ {(goal.current_amount || 0).toLocaleString('de-DE', {minimumFractionDigits:2})}</span>
            <span className="text-sm text-muted-foreground mb-1">von € {(goal.target_amount || 0).toLocaleString('de-DE', {minimumFractionDigits:2})}</span>
          </div>
          <Progress value={pct} className="h-2" />
          <div className="flex items-center justify-between">
            <Badge variant={pct >= 100 ? 'default' : pct >= 75 ? 'secondary' : 'outline'} className="text-xs">
              {pct}% erreicht
            </Badge>
            <span className={`text-xs ${pct >= 100 ? 'text-green-500' : 'text-muted-foreground'}`}>
              {pct >= 100 ? 'Ziel erreicht!' : `noch € ${((goal.target_amount || 0) - (goal.current_amount || 0)).toLocaleString('de-DE', {minimumFractionDigits:2})}`}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Target className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Ziele & Vorgaben</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setYear(y => y - 1)} className="text-xs">{year - 1}</Button>
          <span className="text-sm font-medium">{year}</span>
          <Button variant="outline" size="sm" onClick={() => setYear(y => y + 1)} className="text-xs">{year + 1}</Button>
          <Button size="sm" onClick={() => setShowAdd(!showAdd)} className="gap-1">
            <Plus className="h-3 w-3" />Neues Ziel
          </Button>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <Card>
          <CardHeader><CardTitle>Neue Zielvorgabe</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={save} className="grid gap-3 md:grid-cols-6">
              <div className="space-y-1">
                <Label className="text-xs">Typ</Label>
                <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="yearly">Jährlich</option>
                  <option value="quarterly">Quartal</option>
                  <option value="monthly">Monatlich</option>
                </select>
              </div>
              {form.type === 'quarterly' && (
                <div className="space-y-1">
                  <Label className="text-xs">Quartal</Label>
                  <select value={form.quarter} onChange={e => setForm({...form, quarter: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="">Wählen...</option>
                    {[1,2,3,4].map(q => <option key={q} value={q}>Q{q}</option>)}
                  </select>
                </div>
              )}
              {form.type === 'monthly' && (
                <div className="space-y-1">
                  <Label className="text-xs">Monat</Label>
                  <select value={form.month} onChange={e => setForm({...form, month: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="">Wählen...</option>
                    {monthNames.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
                  </select>
                </div>
              )}
              <div className="space-y-1 md:col-span-2">
                <Label className="text-xs">Zielbetrag (€)</Label>
                <Input type="number" step="0.01" value={form.target_amount} onChange={e => setForm({...form, target_amount: e.target.value})} required />
              </div>
              <div className="space-y-1 md:col-span-2">
                <Label className="text-xs">Beschreibung</Label>
                <Input value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="z.B. Jahresumsatz 2026" />
              </div>
              <div className="flex items-end gap-2">
                <Button type="submit" size="sm">Speichern</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAdd(false)}>Abbrechen</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Yearly Goals */}
      {yearly.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />Jahresziele
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {yearly.map(g => <GoalCard key={g.id} goal={g} />)}
          </div>
        </div>
      )}

      {/* Quarterly Goals */}
      {quarterly.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />Quartalsziele
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {quarterly.map(g => <GoalCard key={g.id} goal={g} />)}
          </div>
        </div>
      )}

      {/* Monthly Goals */}
      {monthly.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />Monatsziele
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {monthly.map(g => <GoalCard key={g.id} goal={g} />)}
          </div>
        </div>
      )}

      {goals.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Keine Ziele für {year} definiert.</p>
            <Button size="sm" onClick={() => setShowAdd(true)} className="mt-4">Erstes Ziel setzen</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
