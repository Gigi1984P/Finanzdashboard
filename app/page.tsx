'use client';

import { useEffect, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Bar, Line, Doughnut, Pie } from 'react-chartjs-2';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, TrendingDown, DollarSign, Receipt, AlertTriangle, Download, X, ShoppingCart, Store, Activity, CalendarDays, Trophy } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const chartBase = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } }, y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } } },
};

const lineOpts = { ...chartBase, plugins: { legend: { display: true, labels: { color: '#a1a1aa' } }, tooltip: { mode: 'index' as const, intersect: false } }, elements: { line: { tension: 0.4 } } };
const doughnutOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa', boxWidth: 12, padding: 8 } } }, cutout: '65%' };
const pieOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa', boxWidth: 12, padding: 8 } } } };
const stackedOpts = { ...chartBase, plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa' } } }, scales: { x: { stacked: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } }, y: { stacked: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } } } };

interface ProfitData { revenue: number; expenses: number; profit: number; margin: number; mrr: number; growth: number; counts: { revenue: number; expenses: number }; }
interface AlertItem { id: number; type: string; message: string; threshold: number; active: boolean; }
interface MonthlyData { month: string; stripe: number; shopify: number; expenses: number; profit: number; }
interface HealthStatus { db: string; stripe: string; shopify: string; }

const tabs = [
  { id: 'overview', label: 'Übersicht', icon: TrendingUp },
  { id: 'revenue', label: 'Einnahmen', icon: DollarSign },
  { id: 'expenses', label: 'Ausgaben', icon: TrendingDown },
  { id: 'transactions', label: 'Transaktionen', icon: Receipt },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
];

const periodOptions = [
  { label: 'Letzte 30 Tage', value: '30d' },
  { label: 'Dieses Quartal', value: 'qtd' },
  { label: 'Dieses Jahr', value: 'ytd' },
  { label: 'Letztes Jahr', value: 'ly' },
];

const goalPeriodOptions = [
  { label: '1 Monat', value: 1 },
  { label: '3 Monate', value: 3 },
  { label: '6 Monate', value: 6 },
  { label: '12 Monate', value: 12 },
];

function YearlyGoal() {
  const [goal, setGoal] = useState<any>(null);
  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;
  useEffect(() => {
    if (!token) return;
    fetch(`/api/goals?year=${new Date().getFullYear()}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => {
        const y = (d.goals || []).find((g: any) => g.type === 'yearly');
        if (y) setGoal(y);
      });
  }, [token]);
  if (!goal) return null;
  const pct = Math.min(100, Math.round((goal.current_amount || 0) / (goal.target_amount || 1) * 100));
  return (
    <Card className="border-l-4 border-l-pink-500">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Trophy className="h-4 w-4 text-pink-500" />Jahresziel {goal.year}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-end justify-between">
          <span className="text-2xl font-bold">€ {(goal.current_amount || 0).toLocaleString('de-DE', {minimumFractionDigits:2})}</span>
          <span className="text-sm text-muted-foreground">von € {(goal.target_amount || 0).toLocaleString('de-DE', {minimumFractionDigits:2})}</span>
        </div>
        <Progress value={pct} className="h-2" />
        <div className="flex items-center justify-between">
          <Badge variant={pct >= 100 ? 'default' : 'outline'} className="text-xs">{pct}% erreicht</Badge>
          <span className={`text-xs ${pct >= 100 ? 'text-green-500' : 'text-muted-foreground'}`}>
            {pct >= 100 ? 'Ziel erreicht!' : `noch € ${((goal.target_amount || 0) - (goal.current_amount || 0)).toLocaleString('de-DE', {minimumFractionDigits:2})}`}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [period, setPeriod] = useState('ytd');
  const [goalPeriod, setGoalPeriod] = useState(12);
  const [stripeData, setStripeData] = useState<any>(null);
  const [profit, setProfit] = useState<ProfitData | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [prevMonthlyData, setPrevMonthlyData] = useState<MonthlyData[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [shopifyShops, setShopifyShops] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein' });
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [monthDetail, setMonthDetail] = useState<any>(null);
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [goals, setGoals] = useState<any[]>([]);

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    loadAll();
  }, [token]);

  const loadAll = async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const [r1, r2, r3, r4, r5, r6, r7, r8, r9] = await Promise.all([
      fetch('/api/stripe', { headers }).catch(() => null),
      fetch('/api/profit', { headers }).catch(() => null),
      fetch('/api/alerts', { headers }).catch(() => null),
      fetch('/api/profit/chart', { headers }).catch(() => null),
      fetch('/api/expenses/category', { headers }).catch(() => null),
      fetch('/api/shopify/shops', { headers }).catch(() => null),
      fetch('/api/transactions?limit=50', { headers }).catch(() => null),
      fetch('/api/health/system', { headers }).catch(() => null),
      fetch(`/api/goals?year=${new Date().getFullYear()}`, { headers }).catch(() => null),
    ]);
    const d1 = r1 ? await r1.json() : null;
    const d2 = r2 ? await r2.json() : null;
    const d3 = r3 ? await r3.json() : null;
    const d4 = r4 ? await r4.json() : null;
    const d5 = r5 ? await r5.json() : null;
    const d6 = r6 ? await r6.json() : null;
    const d7 = r7 ? await r7.json() : null;
    const d8 = r8 ? await r8.json() : null;
    const d9 = r9 ? await r9.json() : null;
    setStripeData(d1);
    setProfit(d2);
    setAlerts(d3?.alerts || []);
    setMonthlyData(d4?.data || []);
    setPrevMonthlyData(d4?.prevData || []);
    setCategoryData(d5?.data || []);
    setShopifyShops(d6?.shops || []);
    setTransactions(d7?.charges || []);
    setHealth(d8);
    setGoals(d9?.goals || []);
    setLoading(false);
  };

  const openMonthDetail = async (month: string) => {
    if (!token) return;
    const res = await fetch(`/api/profit/month-detail?month=${month}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setMonthDetail(data);
    setShowMonthModal(true);
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(expenseForm),
    });
    setShowAddExpense(false);
    setExpenseForm({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein' });
    loadAll();
  };

  const exportCSV = async () => {
    if (!token) return;
    const res = await fetch('/api/export?format=csv', { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finanzreport-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
  };

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  const filteredMonthly = (() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    switch (period) {
      case '30d': {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 30);
        return monthlyData.filter(d => new Date(d.month + '-01') >= cutoff);
      }
      case 'qtd': {
        const qStartMonth = Math.floor((currentMonth - 1) / 3) * 3 + 1;
        return monthlyData.filter(d => {
          const [y, m] = d.month.split('-').map(Number);
          return y === currentYear && m >= qStartMonth;
        });
      }
      case 'ly':
        return monthlyData.filter(d => d.month.startsWith(String(currentYear - 1)));
      default:
        return monthlyData;
    }
  })();

  const accounts = stripeData?.accounts || [];
  const activeAlerts = alerts.filter(a => a.active);
  const labels = filteredMonthly.map(d => d.month.slice(5));

  const profitColors = filteredMonthly.map(d => d.profit >= 0 ? 'rgba(34,197,94,1)' : 'rgba(239,68,68,1)');
  const profitLine = {
    labels,
    datasets: [
      { label: 'Aktuelles Jahr', data: filteredMonthly.map(d => d.profit), borderColor: 'rgba(34,197,94,0.8)', backgroundColor: 'rgba(34,197,94,0.1)', fill: true, pointRadius: 5, pointBackgroundColor: profitColors },
      { label: 'Vorjahr', data: prevMonthlyData.slice(-filteredMonthly.length).map(d => d.profit), borderColor: 'rgba(161,161,170,0.5)', borderDash: [5,5], pointRadius: 3, fill: false },
    ],
  };

  const stackedRevenue = { labels, datasets: [
    { label: 'Stripe', data: filteredMonthly.map(d => d.stripe), backgroundColor: 'rgba(59,130,246,0.8)', borderRadius: 4 },
    { label: 'Shopify', data: filteredMonthly.map(d => d.shopify), backgroundColor: 'rgba(168,85,247,0.8)', borderRadius: 4 },
  ]};
  const expenseBar = { labels, datasets: [{ label: 'Ausgaben', data: filteredMonthly.map(d => d.expenses), backgroundColor: 'rgba(239,68,68,0.8)', borderRadius: 4 }] };
  const sourcePie = { labels: ['Stripe', 'Shopify'], datasets: [{ data: [profit?.revenue || 0, filteredMonthly.reduce((s, d) => s + d.shopify, 0)], backgroundColor: ['rgba(59,130,246,0.8)', 'rgba(168,85,247,0.8)'], borderWidth: 0 }] };
  const categoryColors: Record<string, string> = { hosting: 'rgba(239,68,68,0.8)', software: 'rgba(59,130,246,0.8)', marketing: 'rgba(168,85,247,0.8)', personal: 'rgba(251,191,36,0.8)', steuern: 'rgba(34,197,94,0.8)', sonstiges: 'rgba(161,161,170,0.8)' };
  const categoryChart = { labels: categoryData.map(d => d.category.charAt(0).toUpperCase() + d.category.slice(1)), datasets: [{ data: categoryData.map(d => d.amount), backgroundColor: categoryData.map(d => categoryColors[d.category] || categoryColors.sonstiges), borderWidth: 0 }] };

  // Umsatz-Ziel Liniendiagramm
  const goalLineChart = (() => {
    const yearlyGoal = goals.find((g: any) => g.type === 'yearly');
    if (!yearlyGoal) return null;
    const slice = monthlyData.slice(-goalPeriod);
    const monthlyTarget = (yearlyGoal.target_amount || 0) / 12;
    let cumIst = 0;
    let cumTarget = 0;
    const istData = slice.map((d: any) => { cumIst += d.stripe + d.shopify; return cumIst; });
    const targetData = slice.map(() => { cumTarget += monthlyTarget; return cumTarget; });
    return {
      labels: slice.map((d: any) => d.month.slice(5)),
      datasets: [
        { label: 'Ist (kumuliert)', data: istData, borderColor: 'rgba(59,130,246,0.9)', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, pointRadius: 5, tension: 0.4 },
        { label: 'Ziel (kumuliert)', data: targetData, borderColor: 'rgba(236,72,153,0.9)', borderDash: [8,4], backgroundColor: 'transparent', pointRadius: 4, tension: 0.4 },
      ],
    };
  })();

  const healthColor = (s: string) => s === 'ok' ? 'text-green-500' : s === 'warning' ? 'text-yellow-500' : 'text-red-500';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Finanzdashboard</h1>
          {profit && <p className="text-sm text-muted-foreground">
            Marge: <span className={profit.margin >= 0 ? 'text-green-500' : 'text-red-500'}>{profit.margin}%</span> · MRR: €{profit.mrr.toLocaleString('de-DE', { minimumFractionDigits: 2 })} · Wachstum: {profit.growth >= 0 ? '+' : ''}{profit.growth}%
          </p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {health && (
            <div className="flex items-center gap-2 text-xs">
              <Activity className="h-3 w-3 text-muted-foreground" />
              <span className={healthColor(health.db)}>DB</span>
              <span className={healthColor(health.stripe)}>Stripe</span>
              <span className={healthColor(health.shopify)}>Shopify</span>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1"><Download className="h-3 w-3" />CSV</Button>
          {activeAlerts.length > 0 && <Badge variant="destructive">{activeAlerts.length} Alerts</Badge>}
        </div>
      </div>

      {/* Zeitraum-Selektor */}
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
        <div className="flex gap-1">
          {periodOptions.map(p => (
            <button key={p.value} onClick={() => setPeriod(p.value)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${period === p.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}>{p.label}</button>
          ))}
        </div>
      </div>

      {/* Month Detail Modal */}
      {showMonthModal && monthDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-lg mx-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{monthDetail.month} — Monatsdetails</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setShowMonthModal(false)}><X className="h-4 w-4" /></Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Einnahmen</p>
                  <p className="text-xl font-bold">€ {monthDetail.revenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                  <p className={`text-xs ${Number(monthDetail.changes.revenue) >= 0 ? 'text-green-500' : 'text-red-500'}`}>{Number(monthDetail.changes.revenue) >= 0 ? '+' : ''}{monthDetail.changes.revenue}% ggü. Vormonat</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Ausgaben</p>
                  <p className="text-xl font-bold">€ {monthDetail.expenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                  <p className={`text-xs ${Number(monthDetail.changes.expenses) >= 0 ? 'text-red-500' : 'text-green-500'}`}>{Number(monthDetail.changes.expenses) >= 0 ? '+' : ''}{monthDetail.changes.expenses}% ggü. Vormonat</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Profit</p>
                  <p className={`text-xl font-bold ${monthDetail.profit >= 0 ? 'text-green-500' : 'text-red-500'}`}>€ {monthDetail.profit.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                  <p className="text-xs text-muted-foreground">Vormonat: € {monthDetail.prev.profit.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Profit-Delta</p>
                  <p className={`text-xl font-bold ${Number(monthDetail.changes.profit) >= 0 ? 'text-green-500' : 'text-red-500'}`}>€ {monthDetail.changes.profit}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border pb-px overflow-x-auto">
        {tabs.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setActiveTab(t.id)} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors rounded-t-md whitespace-nowrap ${activeTab === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}>
              <Icon className="h-4 w-4" />{t.label}
            </button>
          );
        })}
      </div>

      {/* ÜBERSICHT */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {profit && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-l-4 border-l-blue-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><DollarSign className="h-4 w-4 text-blue-500" />Einnahmen</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">€ {profit.revenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent></Card>
              <Card className="border-l-4 border-l-red-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><TrendingDown className="h-4 w-4 text-red-500" />Ausgaben</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">€ {profit.expenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent></Card>
              <Card className="border-l-4 border-l-green-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><TrendingUp className="h-4 w-4 text-green-500" />Profit</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">€ {profit.profit.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent></Card>
              <Card className="border-l-4 border-l-purple-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><DollarSign className="h-4 w-4 text-purple-500" />MRR</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">€ {profit.mrr.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent></Card>
              <Card className="border-l-4 border-l-yellow-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Receipt className="h-4 w-4 text-yellow-500" />Transaktionen</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{profit.counts.revenue}</div></CardContent></Card>
              <YearlyGoal />
            </div>
          )}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />Profit-Trend mit Vorjahr</CardTitle></CardHeader>
            <CardContent className="h-72">
              <div className="h-full"><Line data={profitLine} options={lineOpts} /></div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                {filteredMonthly.map(d => (
                  <button key={d.month} onClick={() => openMonthDetail(d.month)} className="inline-block mx-1 px-2 py-0.5 rounded bg-muted hover:bg-primary/20 text-xs transition-colors">{d.month.slice(5)}</button>
                ))}
              </p>
            </CardContent>
          </Card>

          {/* Umsatz-Ziel Liniendiagramm */}
          {goalLineChart && (
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <CardTitle className="flex items-center gap-2"><Trophy className="h-4 w-4 text-pink-500" />Umsatz vs. Ziel (kumuliert)</CardTitle>
                  <div className="flex gap-1">
                    {goalPeriodOptions.map(p => (
                      <button key={p.value} onClick={() => setGoalPeriod(p.value)} className={`px-2 py-1 text-xs font-medium rounded transition-colors ${goalPeriod === p.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}>{p.label}</button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="h-72">
                <div className="h-full"><Line data={goalLineChart} options={lineOpts} /></div>
              </CardContent>
            </Card>
          )}

          <Card><CardHeader><CardTitle>Verbundene Konten</CardTitle></CardHeader><CardContent>
            <div className="flex gap-2 flex-wrap">
              {accounts.length === 0 && <span className="text-muted-foreground text-sm">Keine Stripe-Konten verbunden</span>}
              {accounts.map((acc: any) => <Badge key={acc.name} variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-sm">{acc.name} ({acc.mode === 'live' ? 'LIVE' : 'TEST'})</Badge>)}
            </div>
          </CardContent></Card>

          {shopifyShops.length > 0 && (
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><Store className="h-4 w-4" />Verbundene Shops</CardTitle></CardHeader><CardContent>
              <div className="flex gap-2 flex-wrap">{shopifyShops.map(s => <Badge key={s.shop_domain} variant="secondary">{s.shop_name || s.shop_domain}</Badge>)}</div>
            </CardContent></Card>
          )}
        </div>
      )}

      {/* EINNAHMEN */}
      {activeTab === 'revenue' && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><ShoppingCart className="h-4 w-4" />Einnahmen nach Quelle</CardTitle></CardHeader><CardContent className="h-64"><Bar data={stackedRevenue} options={stackedOpts} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><Store className="h-4 w-4" />Revenue by Source</CardTitle></CardHeader><CardContent className="h-64 flex justify-center"><Pie data={sourcePie} options={pieOpts} /></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>Accounts</CardTitle></CardHeader><CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{accounts.map((acc: any) => (
              <div key={acc.name} className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center justify-between"><span className="font-bold">{acc.name}</span><Badge variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-xs">{acc.mode === 'live' ? 'LIVE' : 'TEST'}</Badge></div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><p className="text-muted-foreground">Gesamt</p><p className="font-medium">€ {(acc.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="text-muted-foreground">Monat</p><p className="font-medium">€ {(acc.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="text-muted-foreground">Jahr</p><p className="font-medium">€ {(acc.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="text-muted-foreground">Transaktionen</p><p className="font-medium">{acc.totalCharges || 0}</p></div>
                </div>
              </div>
            ))}</div>
          </CardContent></Card>
        </div>
      )}

      {/* AUSGABEN */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Ausgaben</h2>
            <Button size="sm" onClick={() => setShowAddExpense(!showAddExpense)}>{showAddExpense ? 'Abbrechen' : 'Neue Ausgabe'}</Button>
          </div>
          {showAddExpense && (
            <Card><CardContent className="pt-4"><form onSubmit={addExpense} className="grid gap-3 md:grid-cols-5">
              <div className="space-y-1"><Label className="text-xs">Beschreibung</Label><Input value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Betrag (€)</Label><Input type="number" step="0.01" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Kategorie</Label>
                <select value={expenseForm.category} onChange={e => setExpenseForm({...expenseForm, category: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="sonstiges">Sonstiges</option><option value="hosting">Hosting</option><option value="software">Software</option>
                  <option value="marketing">Marketing</option><option value="personal">Personal</option><option value="steuern">Steuern</option>
                </select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Account</Label><Input value={expenseForm.account_name} onChange={e => setExpenseForm({...expenseForm, account_name: e.target.value})} /></div>
              <div className="flex items-end gap-2"><Button type="submit" size="sm">Speichern</Button><Button type="button" variant="ghost" size="sm" onClick={() => setShowAddExpense(false)}>Abbrechen</Button></div>
            </form></CardContent></Card>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><TrendingDown className="h-4 w-4" />Ausgaben pro Monat</CardTitle></CardHeader><CardContent className="h-64"><Bar data={expenseBar} options={chartBase} /></CardContent></Card>
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><Receipt className="h-4 w-4" />Ausgaben nach Kategorie</CardTitle></CardHeader><CardContent className="h-64 flex justify-center">{categoryData.length > 0 ? <Doughnut data={categoryChart} options={doughnutOpts} /> : <p className="text-muted-foreground text-sm mt-20">Keine Ausgaben</p>}</CardContent></Card>
          </div>
        </div>
      )}

      {/* TRANSAKTIONEN */}
      {activeTab === 'transactions' && (
        <Card>
          <CardHeader><CardTitle>Letzte Transaktionen</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead className="border-b bg-muted/50"><tr><th className="px-3 py-2 text-left">ID</th><th className="px-3 py-2 text-left">Account</th><th className="px-3 py-2 text-right">Betrag</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">Datum</th></tr></thead>
                <tbody className="divide-y">
                  {transactions.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">Keine Transaktionen</td></tr>}
                  {transactions.map((t: any) => (
                    <tr key={t.id} className="hover:bg-muted/30">
                      <td className="px-3 py-2 font-mono text-xs">{t.stripe_charge_id?.slice(-12)}</td>
                      <td className="px-3 py-2">{t.account_name}</td>
                      <td className="px-3 py-2 text-right">€ {(t.amount || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                      <td className="px-3 py-2"><Badge variant={t.paid ? 'default' : 'secondary'} className="text-xs">{t.status}</Badge></td>
                      <td className="px-3 py-2 text-muted-foreground">{t.created_at ? new Date(t.created_at).toLocaleDateString('de-DE') : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ALERTS */}
      {activeTab === 'alerts' && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-yellow-500" />Alerts ({activeAlerts.length})</CardTitle></CardHeader>
          <CardContent>
            {activeAlerts.length === 0 ? <p className="text-muted-foreground">Keine aktiven Alerts.</p> : (
              <div className="space-y-2">{activeAlerts.map(a => (
                <div key={a.id} className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  <span>{a.message.replace('{threshold}', String(a.threshold))}</span>
                </div>
              ))}</div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
