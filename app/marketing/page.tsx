'use client';

import { useEffect, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TrendingUp, TrendingDown, DollarSign, Plus, Target, MousePointer, Eye, Users, ArrowUpRight, ArrowDownRight } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler);

const chartBase = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } }, y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' } } },
};

const lineOpts = { ...chartBase, plugins: { legend: { display: true, labels: { color: '#a1a1aa' } }, tooltip: { mode: 'index' as const, intersect: false } }, elements: { line: { tension: 0.4 } } };

interface ChannelData {
  id: number;
  name: string;
  category: string;
  color: string;
  budget: number;
  spent: number;
  revenue: number;
  clicks: number;
  impressions: number;
  conversions: number;
  campaign_count: number;
  roi: number;
  roas: number;
  cpa: number;
  ctr: number;
}

interface CampaignData {
  id: number;
  channel_id: number;
  channel_name: string;
  color: string;
  name: string;
  budget: number;
  spent: number;
  start_date: string;
  end_date: string;
  revenue_attributed: number;
  clicks: number;
  impressions: number;
  conversions: number;
  active: boolean;
  roi: number;
  roas: number;
  cpa: number;
  ctr: number;
  budget_utilization: number;
}

const categoryLabels: Record<string, string> = {
  paid_ads: 'Bezahlte Werbung',
  social: 'Social Media',
  email: 'E-Mail Marketing',
  seo: 'SEO / Content',
  affiliate: 'Affiliate',
  other: 'Sonstiges',
};

export default function MarketingPage() {
  const [channels, setChannels] = useState<ChannelData[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignData[]>([]);
  const [totals, setTotals] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAddCampaign, setShowAddCampaign] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<number | null>(null);
  const [campaignForm, setCampaignForm] = useState({ channel_id: '', name: '', budget: '', start_date: '', end_date: '' });
  const [editForm, setEditForm] = useState<any>({});

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  useEffect(() => { if (token) loadAll(); }, [token]);

  const loadAll = async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const [r1, r2] = await Promise.all([
      fetch('/api/marketing/channels', { headers }).catch(() => null),
      fetch('/api/marketing/campaigns', { headers }).catch(() => null),
    ]);
    const d1 = r1 ? await r1.json() : null;
    const d2 = r2 ? await r2.json() : null;
    setChannels(d1?.channels || []);
    setTotals(d1?.totals || null);
    setCampaigns(d2?.campaigns || []);
    setLoading(false);
  };

  const addCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await fetch('/api/marketing/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        channel_id: Number(campaignForm.channel_id),
        name: campaignForm.name,
        budget: Number(campaignForm.budget),
        start_date: campaignForm.start_date,
        end_date: campaignForm.end_date || null,
      }),
    });
    setShowAddCampaign(false);
    setCampaignForm({ channel_id: '', name: '', budget: '', start_date: '', end_date: '' });
    loadAll();
  };

  const saveEdit = async (id: number) => {
    if (!token) return;
    await fetch(`/api/marketing/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(editForm),
    });
    setEditingCampaign(null);
    loadAll();
  };

  const deleteCampaign = async (id: number) => {
    if (!token || !confirm('Kampagne wirklich löschen?')) return;
    await fetch(`/api/marketing/campaigns/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    loadAll();
  };

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  // Charts
  const roiChart = {
    labels: channels.map(c => c.name),
    datasets: [{
      label: 'ROI (%)',
      data: channels.map(c => c.roi),
      backgroundColor: channels.map(c => c.roi >= 0 ? `${c.color}CC` : 'rgba(239,68,68,0.8)'),
      borderRadius: 4,
    }],
  };

  const revenueVsSpendChart = {
    labels: channels.map(c => c.name),
    datasets: [
      { label: 'Einnahmen', data: channels.map(c => c.revenue), backgroundColor: 'rgba(34,197,94,0.8)', borderRadius: 4 },
      { label: 'Ausgaben', data: channels.map(c => c.spent), backgroundColor: 'rgba(239,68,68,0.8)', borderRadius: 4 },
    ],
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">ROI Tracker</h1>
          <p className="text-sm text-muted-foreground">Marketing-Kanäle: Ausgaben vs. Einnahmen</p>
        </div>
        <Button size="sm" onClick={() => setShowAddCampaign(!showAddCampaign)}><Plus className="h-4 w-4 mr-1" />Neue Kampagne</Button>
      </div>

      {totals && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-green-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><TrendingUp className="h-4 w-4 text-green-500" />Gesamt ROI</CardTitle></CardHeader><CardContent>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">{totals.roi}%</span>
              {totals.roi >= 0 ? <ArrowUpRight className="h-5 w-5 text-green-500" /> : <ArrowDownRight className="h-5 w-5 text-red-500" />}
            </div>
          </CardContent></Card>

          <Card className="border-l-4 border-l-blue-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><DollarSign className="h-4 w-4 text-blue-500" />ROAS</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{totals.roas}x</div></CardContent></Card>

          <Card className="border-l-4 border-l-purple-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Target className="h-4 w-4 text-purple-500" />CPA</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">€ {totals.cpa}</div></CardContent></Card>

          <Card className="border-l-4 border-l-yellow-500"><CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><MousePointer className="h-4 w-4 text-yellow-500" />CTR</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{totals.ctr}%</div></CardContent></Card>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />ROI pro Kanal (%)</CardTitle></CardHeader><CardContent className="h-64"><Bar data={roiChart} options={chartBase} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><DollarSign className="h-4 w-4" />Einnahmen vs. Ausgaben</CardTitle></CardHeader><CardContent className="h-64"><Bar data={revenueVsSpendChart} options={{ ...chartBase, plugins: { legend: { display: true, labels: { color: '#a1a1aa' } } } }} /></CardContent></Card>
      </div>

      {showAddCampaign && (
        <Card><CardContent className="pt-4"><form onSubmit={addCampaign} className="grid gap-3 md:grid-cols-6">
          <div className="space-y-1"><Label className="text-xs">Kanal</Label>
            <select value={campaignForm.channel_id} onChange={e => setCampaignForm({...campaignForm, channel_id: e.target.value})} required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="">Wählen...</option>
              {channels.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-1"><Label className="text-xs">Name</Label><Input value={campaignForm.name} onChange={e => setCampaignForm({...campaignForm, name: e.target.value})} required /></div>
          <div className="space-y-1"><Label className="text-xs">Budget (€)</Label><Input type="number" step="0.01" value={campaignForm.budget} onChange={e => setCampaignForm({...campaignForm, budget: e.target.value})} required /></div>
          <div className="space-y-1"><Label className="text-xs">Start</Label><Input type="date" value={campaignForm.start_date} onChange={e => setCampaignForm({...campaignForm, start_date: e.target.value})} required /></div>
          <div className="space-y-1"><Label className="text-xs">Ende (opt.)</Label><Input type="date" value={campaignForm.end_date} onChange={e => setCampaignForm({...campaignForm, end_date: e.target.value})} /></div>
          <div className="flex items-end gap-2"><Button type="submit" size="sm">Speichern</Button><Button type="button" variant="ghost" size="sm" onClick={() => setShowAddCampaign(false)}>Abbrechen</Button></div>
        </form></CardContent></Card>
      )}

      <Card><CardHeader><CardTitle className="flex items-center gap-2"><Eye className="h-4 w-4" />Kampagnen</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <table className="w-full text-sm min-w-[800px]">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-3 py-2 text-left">Kanal</th>
                  <th className="px-3 py-2 text-left">Kampagne</th>
                  <th className="px-3 py-2 text-right">Budget</th>
                  <th className="px-3 py-2 text-right">Ausgaben</th>
                  <th className="px-3 py-2 text-right">Einnahmen</th>
                  <th className="px-3 py-2 text-right">ROI</th>
                  <th className="px-3 py-2 text-right">ROAS</th>
                  <th className="px-3 py-2 text-center">Status</th>
                  <th className="px-3 py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {campaigns.length === 0 && <tr><td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">Keine Kampagnen</td></tr>}
                {campaigns.map((cp: CampaignData) => (
                  <tr key={cp.id} className="hover:bg-muted/30">
                    {editingCampaign === cp.id ? (
                      <>
                        <td className="px-3 py-2"><span style={{ color: cp.color }}>●</span> {cp.channel_name}</td>
                        <td className="px-3 py-2"><Input size={1} value={editForm.name || cp.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="h-7 text-xs" /></td>
                        <td className="px-3 py-2 text-right"><Input size={1} type="number" step="0.01" value={editForm.budget !== undefined ? editForm.budget : cp.budget} onChange={e => setEditForm({...editForm, budget: Number(e.target.value)})} className="h-7 text-xs text-right" /></td>
                        <td className="px-3 py-2 text-right"><Input size={1} type="number" step="0.01" value={editForm.spent !== undefined ? editForm.spent : cp.spent} onChange={e => setEditForm({...editForm, spent: Number(e.target.value)})} className="h-7 text-xs text-right" /></td>
                        <td className="px-3 py-2 text-right"><Input size={1} type="number" step="0.01" value={editForm.revenue_attributed !== undefined ? editForm.revenue_attributed : cp.revenue_attributed} onChange={e => setEditForm({...editForm, revenue_attributed: Number(e.target.value)})} className="h-7 text-xs text-right" /></td>
                        <td className="px-3 py-2 text-right"></td>
                        <td className="px-3 py-2 text-right"></td>
                        <td className="px-3 py-2 text-center"><Badge variant={cp.active ? 'default' : 'secondary'} className="text-xs">{cp.active ? 'Aktiv' : 'Pausiert'}</Badge></td>
                        <td className="px-3 py-2 text-right">
                          <Button variant="ghost" size="sm" onClick={() => saveEdit(cp.id)}>Speichern</Button>
                          <Button variant="ghost" size="sm" onClick={() => { setEditingCampaign(null); setEditForm({}); }}>Abbruch</Button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2"><span style={{ color: cp.color }}>●</span> {cp.channel_name}</td>
                        <td className="px-3 py-2 font-medium">{cp.name}</td>
                        <td className="px-3 py-2 text-right">€ {cp.budget.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                        <td className="px-3 py-2 text-right">€ {cp.spent.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                        <td className="px-3 py-2 text-right">€ {cp.revenue_attributed.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                        <td className="px-3 py-2 text-right"><span className={cp.roi >= 0 ? 'text-green-500' : 'text-red-500'}>{cp.roi}%</span></td>
                        <td className="px-3 py-2 text-right">{cp.roas}x</td>
                        <td className="px-3 py-2 text-center"><Badge variant={cp.active ? 'default' : 'secondary'} className="text-xs">{cp.active ? 'Aktiv' : 'Pausiert'}</Badge></td>
                        <td className="px-3 py-2 text-right">
                          <Button variant="ghost" size="sm" onClick={() => { setEditingCampaign(cp.id); setEditForm({ name: cp.name, budget: cp.budget, spent: cp.spent, revenue_attributed: cp.revenue_attributed }); }}>Bearbeiten</Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteCampaign(cp.id)}>Löschen</Button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card><CardHeader><CardTitle>Kanäle Übersicht</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {channels.map((ch: ChannelData) => (
              <div key={ch.id} className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ch.color }}></span>
                  <span className="font-bold">{ch.name}</span>
                  <Badge variant="outline" className="text-xs ml-auto">{categoryLabels[ch.category] || ch.category}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><p className="text-muted-foreground text-xs">Budget</p><p>€ {ch.budget.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="text-muted-foreground text-xs">Ausgaben</p><p>€ {ch.spent.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="text-muted-foreground text-xs">Einnahmen</p><p className="text-green-500">€ {ch.revenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="text-muted-foreground text-xs">ROI</p><p className={ch.roi >= 0 ? 'text-green-500' : 'text-red-500'}>{ch.roi}%</p></div>
                  <div><p className="text-muted-foreground text-xs">ROAS</p><p>{ch.roas}x</p></div>
                  <div><p className="text-muted-foreground text-xs">CPA</p><p>€ {ch.cpa}</p></div>
                  <div><p className="text-muted-foreground text-xs">CTR</p><p>{ch.ctr}%</p></div>
                  <div><p className="text-muted-foreground text-xs">Kampagnen</p><p>{ch.campaign_count}</p></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
