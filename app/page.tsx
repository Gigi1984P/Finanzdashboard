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
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Receipt } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

interface StripeAccount {
  name: string;
  mode: string;
  monthRevenue: number;
  yearRevenue: number;
  totalRevenue: number;
  totalCharges: number;
}

interface MonthlyData {
  month: string;
  revenue: number;
  charges: number;
}

interface StripeData {
  accounts: StripeAccount[];
  total: { monthRevenue: number; yearRevenue: number; totalRevenue: number; totalCharges: number };
}

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
  },
};

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { mode: 'index' as const, intersect: false } },
  elements: { line: { tension: 0.4 } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } },
  },
};

function useChartColors() {
  return {
    primary: 'rgba(59, 130, 246, 0.8)',
    primaryLight: 'rgba(59, 130, 246, 0.2)',
    accent: 'rgba(168, 85, 247, 0.8)',
    accentLight: 'rgba(168, 85, 247, 0.2)',
    success: 'rgba(34, 197, 94, 0.8)',
    warning: 'rgba(251, 191, 36, 0.8)',
    danger: 'rgba(239, 68, 68, 0.8)',
  };
}

export default function DashboardPage() {
  const [stripeData, setStripeData] = useState<StripeData | null>(null);
  const [chartData, setChartData] = useState<{ monthlyByAccount: any[]; monthlyTotal: MonthlyData[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const colors = useChartColors();

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { setLoading(false); return; }

    (async () => {
      const [res1, res2] = await Promise.all([
        fetch('/api/stripe', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
        fetch('/api/stripe/chart', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);
      const stripe = res1 ? await res1.json() : null;
      const charts = res2 ? await res2.json() : null;
      setStripeData(stripe);
      setChartData(charts);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  const total = stripeData?.total;
  const accounts = stripeData?.accounts || [];
  const monthlyTotal = chartData?.monthlyTotal || [];
  const monthlyByAccount = chartData?.monthlyByAccount || [];

  // Letzte 12 Monate sortiert
  const labels = monthlyTotal.map(m => m.month).reverse();
  const revenues = monthlyTotal.map(m => m.revenue).reverse();
  const charges = monthlyTotal.map(m => m.charges).reverse();

  // Bar Chart: Monatliche Einnahmen
  const barChartData = {
    labels,
    datasets: [{
      label: 'Einnahmen (€)',
      data: revenues,
      backgroundColor: colors.primary,
      borderRadius: 4,
      barThickness: 24,
    }],
  };

  // Line Chart: Trend
  const lineChartData = {
    labels,
    datasets: [{
      label: 'Einnahmen (€)',
      data: revenues,
      borderColor: colors.accent,
      backgroundColor: colors.accentLight,
      fill: true,
      pointRadius: 4,
      pointHoverRadius: 6,
      pointBackgroundColor: colors.accent,
    }],
  };

  // Doughnut: Account-Verteilung
  const liveTotal = accounts.filter(a => a.mode === 'live').reduce((s, a) => s + a.totalRevenue, 0);
  const testTotal = accounts.filter(a => a.mode === 'test').reduce((s, a) => s + a.totalRevenue, 0);
  const doughnutData = {
    labels: ['Live', 'Test'],
    datasets: [{
      data: [liveTotal, testTotal],
      backgroundColor: [colors.success, colors.warning],
      borderWidth: 0,
    }],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const, labels: { color: '#a1a1aa' } } },
    cutout: '70%',
  };

  const prevMonth = monthlyTotal[1]?.revenue || 0;
  const thisMonth = monthlyTotal[0]?.revenue || 0;
  const monthChange = prevMonth > 0 ? ((thisMonth - prevMonth) / prevMonth) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Stripe Einnahmen</h1>
        {monthChange >= 0 ? (
          <Badge variant="default" className="gap-1"><TrendingUp className="h-3 w-3" /> +{monthChange.toFixed(1)}% vs. Vormonat</Badge>
        ) : (
          <Badge variant="destructive" className="gap-1"><TrendingDown className="h-3 w-3" /> {monthChange.toFixed(1)}% vs. Vormonat</Badge>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <DollarSign className="h-4 w-4 text-blue-500" /> Gesamteinnahmen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€ {(total?.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <DollarSign className="h-4 w-4 text-purple-500" /> Dieser Monat
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€ {(total?.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <DollarSign className="h-4 w-4 text-green-500" /> Dieses Jahr
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€ {(total?.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-yellow-500">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Receipt className="h-4 w-4 text-yellow-500" /> Transaktionen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{total?.totalCharges || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monatliche Einnahmen</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <Bar data={barChartData} options={chartOptions} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Trend (12 Monate)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <Line data={lineChartData} options={lineOptions} />
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Live vs Test</CardTitle>
          </CardHeader>
          <CardContent className="h-56 flex justify-center">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {accounts.map(acc => (
                <div key={acc.name} className="rounded-lg border p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{acc.name}</span>
                    <Badge variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-xs">
                      {acc.mode === 'live' ? 'LIVE' : 'TEST'}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">Gesamt</p>
                      <p className="font-medium">€ {(acc.totalRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Monat</p>
                      <p className="font-medium">€ {(acc.monthRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Jahr</p>
                      <p className="font-medium">€ {(acc.yearRevenue || 0).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Transaktionen</p>
                      <p className="font-medium">{acc.totalCharges || 0}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Account Detail-Tabelle */}
      {accounts.length > 0 && (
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
                  {accounts.map(acc => (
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
