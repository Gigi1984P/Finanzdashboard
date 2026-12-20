'use client';

import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Doughnut, Pie } from 'react-chartjs-2';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  TrendingUp, TrendingDown, DollarSign, Receipt, AlertTriangle,
  Download, Plus, X, ShoppingCart, Store
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const chartBase = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
  },
};

const lineOpts = {
  ...chartBase,
  plugins: { legend: { display: false }, tooltip: { mode: 'index' as const, intersect: false } },
  elements: { line: { tension: 0.4 } },
};

const doughnutOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa', boxWidth: 12, padding: 8 } } },
  cutout: '65%',
};

const pieOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa', boxWidth: 12, padding: 8 } } },
};

const stackedOpts = {
  ...chartBase,
  plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa' } } },
  scales: {
    x: { stacked: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
    y: { stacked: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
  },
};

interface ProfitData {
  revenue: number; expenses: number; profit: number; margin: number;
  mrr: number; growth: number; counts: { revenue: number; expenses: number };
}

interface AlertItem { id: number; type: string; message: string; threshold: number; active: boolean; }

interface MonthlyData {
  month: string; stripe: number; shopify: number; expenses: number; profit: number;
}

export default function DashboardPage() {
  const [stripeData, setStripeData] = useState<any>(null);
  const [chartData, setChartData] = useState<any>(null);
  const [profit, setProfit] = useState<ProfitData | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [shopifyShops, setShopifyShops] = useState<any[]>([]);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein' });
  const [loading, setLoading] = useState(true);
  const [mobileView, setMobileView] = useState(false);

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    loadAll();
    const checkMobile = () => setMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [token]);

  const loadAll = async () => {
    if (!token) return;
    const [r1, r2, r3, r4, r5, r6, r7] = await Promise.all([
      fetch('/api/stripe', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      fetch('/api/stripe/chart', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      fetch('/api/profit', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      fetch('/api/alerts', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      fetch('/api/profit/chart', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      fetch('/api/expenses/category', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      fetch('/api/shopify/shops', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
    ]);
    const d1 = r1 ? await r1.json() : null;
    const d2 = r2 ? await r2.json() : null;
    const d3 = r3 ? await r3.json() : null;
    const d4 = r4 ? await r4.json() : null;
    const d5 = r5 ? await r5.json() : null;
    const d6 = r6 ? await r6.json() : null;
    const d7 = r7 ? await r7.json() : null;
    setStripeData(d1);
    setChartData(d2);
    setProfit(d3);
    setAlerts(d4?.alerts || []);
    setMonthlyData(d5?.data || []);
    setCategoryData(d6?.data || []);
    setShopifyShops(d7?.shops || []);
    setLoading(false);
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

  const exportCSV = async (month?: string) => {
    if (!token) return;
    const url = month ? `/api/export?format=csv&month=${month}` : '/api/export?format=csv';
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finanzreport-${month || new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
  };

  const loadTransactions = async () => {
    if (!token) return;
    const res = await fetch('/api/transactions?limit=50', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setTransactions(data.charges || []);
  };

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  const accounts = stripeData?.accounts || [];
  const activeAlerts = alerts.filter(a => a.active);

  // Neue Chart-Daten
  const labels = monthlyData.map(d => d.month.slice(5)); // MM
  
  const stackedRevenue = {
    labels,
    datasets: [
      { label: 'Stripe', data: monthlyData.map(d => d.stripe), backgroundColor: 'rgba(59,130,246,0.8)', borderRadius: 4 },
      { label: 'Shopify', data: monthlyData.map(d => d.shopify), backgroundColor: 'rgba(168,85,247,0.8)', borderRadius: 4 },
    ],
  };

  const expenseBar = {
    labels,
    datasets: [{ label: 'Ausgaben', data: monthlyData.map(d => d.expenses), backgroundColor: 'rgba(239,68,68,0.8)', borderRadius: 4 }],
  };

  const profitColors = monthlyData.map(d => d.profit >= 0 ? 'rgba(34,197,94,1)' : 'rgba(239,68,68,1)');
  const profitLine = {
    labels,
    datasets: [{
      label: 'Profit',
      data: monthlyData.map(d => d.profit),
      borderColor: 'rgba(34,197,94,0.8)',
      backgroundColor: 'rgba(34,197,94,0.1)',
      fill: true,
      pointRadius: 5,
      pointBackgroundColor: profitColors,
    }],
  };

  const sourcePie = {
    labels: ['Stripe', 'Shopify'],
    datasets: [{
      data: [profit?.revenue || 0, monthlyData.reduce((s, d) => s + d.shopify, 0)],
      backgroundColor: ['rgba(59,130,246,0.8)', 'rgba(168,85,247,0.8)'],
      borderWidth: 0,
    }],
  };

  const categoryColors = {
    hosting: 'rgba(239,68,68,0.8)', software: 'rgba(59,130,246,0.8)',
    marketing: 'rgba(168,85,247,0.8)', personal: 'rgba(251,191,36,0.8)',
    steuern: 'rgba(34,197,94,0.8)', sonstiges: 'rgba(161,161,170,0.8)',
  };

  const categoryChart = {
    labels: categoryData.map(d => d.category.charAt(0).toUpperCase() + d.category.slice(1)),
    datasets: [{
      data: categoryData.map(d => d.amount),
      backgroundColor: categoryData.map(d => categoryColors[d.category as keyof typeof categoryColors] || categoryColors.sonstiges),
      borderWidth: 0,
    }],
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Finanzdashboard</h1>
          {profit && (
            <p className="text-sm text-muted-foreground">
              Marge: <span className={profit.margin >= 0 ? 'text-green-500' : 'text-red-500'}>{profit.margin}%</span>
              {' · '}MRR: €{profit.mrr.toLocaleString('de-DE', { minimumFractionDigits: 2 })}
              {' · '}Wachstum: {profit.growth >= 0 ? '+' : ''}{profit.growth}%
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowAddExpense(!showAddExpense)} className="gap-1"><Plus className="h-3 w-3" /> Ausgabe</Button>
          <Button variant="outline" size="sm" onClick={() => exportCSV()} className="gap-1"><Download className="h-3 w-3" /> CSV</Button>
          <Button variant="outline" size="sm" onClick={loadTransactions} className="gap-1"><Receipt className="h-3 w-3" /> Transaktionen</Button>
          {activeAlerts.length > 0 && (
            <Button variant="destructive" size="sm" onClick={() => setShowAlerts(!showAlerts)} className="gap-1"><AlertTriangle className="h-3 w-3" /> {activeAlerts.length}</Button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {showAlerts && activeAlerts.length > 0 && (
        <div className="space-y-2">
          {activeAlerts.map(alert => (
            <div key={alert.id} className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <span>{alert.message.replace('{threshold}', String(alert.threshold))}</span>
              <button onClick={() => setShowAlerts(false)} className="ml-auto"><X className="h-3 w-3" /></button>
            </div>
          ))}
        </div>
      )}

      {/* Add Expense Form */}
      {showAddExpense && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Neue Ausgabe</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addExpense} className="grid gap-3 md:grid-cols-5">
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
            </form>
          </CardContent>
        </Card>
      )}

      {/* Profit KPIs */}
      {profit && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><DollarSign className="h-4 w-4 text-blue-500" /> Einnahmen</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">€ {profit.revenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><TrendingDown className="h-4 w-4 text-red-500" /> Ausgaben</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">€ {profit.expenses.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><TrendingUp className="h-4 w-4 text-green-500" /> Profit</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">€ {profit.profit.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><DollarSign className="h-4 w-4 text-purple-500" /> MRR</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">€ {profit.mrr.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div></CardContent>
          </Card>
          <Card className="border-l-4 border-l-yellow-500">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Receipt className="h-4 w-4 text-yellow-500" /> Transaktionen</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{profit.counts.revenue}</div></CardContent>
          </Card>
        </div>
      )}

      {/* Chart Row 1: Stacked Revenue + Expenses */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ShoppingCart className="h-4 w-4" /> Einnahmen nach Quelle</CardTitle></CardHeader>
          <CardContent className={mobileView ? 'h-40' : 'h-64'}><Bar data={stackedRevenue} options={stackedOpts} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><TrendingDown className="h-4 w-4" /> Ausgaben pro Monat</CardTitle></CardHeader>
          <CardContent className={mobileView ? 'h-40' : 'h-64'}><Bar data={expenseBar} options={chartBase} /></CardContent>
        </Card>
      </div>

      {/* Chart Row 2: Profit-Trend + Source Pie */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Profit-Trend (12 Monate)</CardTitle></CardHeader>
          <CardContent className={mobileView ? 'h-40' : 'h-64'}><Line data={profitLine} options={lineOpts} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Store className="h-4 w-4" /> Revenue by Source</CardTitle></CardHeader>
          <CardContent className="h-56 flex justify-center"><Pie data={sourcePie} options={pieOpts} /></CardContent>
        </Card>
      </div>

      {/* Chart Row 3: Category Doughnut + Account Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Receipt className="h-4 w-4" /> Ausgaben nach Kategorie</CardTitle></CardHeader>
          <CardContent className="h-56 flex justify-center">
            {categoryData.length > 0 ? <Doughnut data={categoryChart} options={doughnutOpts} /> : <p className="text-muted-foreground text-sm mt-20">Keine Ausgaben</p>}
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader><CardTitle>Accounts</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {accounts.map((acc: any) => (
                <div key={acc.name} className="rounded-lg border p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{acc.name}</span>
                    <Badge variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-xs">{acc.mode === 'live' ? 'LIVE' : 'TEST'}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><p className="text-muted-foreground">Gesamt</p><p className="font-medium">€ {(acc.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                    <div><p className="text-muted-foreground">Monat</p><p className="font-medium">€ {(acc.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                    <div><p className="text-muted-foreground">Jahr</p><p className="font-medium">€ {(acc.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                    <div><p className="text-muted-foreground">Transaktionen</p><p className="font-medium">{acc.totalCharges || 0}</p></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Shopify Shops */}
      {shopifyShops.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Shopify Shops</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {shopifyShops.map((shop: any) => (
                <div key={shop.shop_domain} className="rounded-lg border p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{shop.shop_name || shop.shop_domain}</span>
                    <Badge variant="secondary" className="text-xs">SHOPIFY</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground">{shop.shop_domain}</div>
                  <div className="text-sm">Verbunden: {shop.connected_at ? new Date(shop.connected_at).toLocaleDateString('de-DE') : '-'}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transactions */}
      {transactions.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Letzte Transaktionen</CardTitle><Button variant="ghost" size="sm" onClick={() => setTransactions([])}><X className="h-4 w-4" /></Button></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead className="border-b bg-muted/50"><tr><th className="px-3 py-2 text-left">ID</th><th className="px-3 py-2 text-left">Account</th><th className="px-3 py-2 text-right">Betrag</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">Datum</th></tr></thead>
                <tbody className="divide-y">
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
    </div>
  );
}
