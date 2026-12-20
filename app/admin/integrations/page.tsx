'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, RefreshCw, Plus, Pencil, Check, X } from 'lucide-react';

interface StripeAccount {
  id: number;
  name: string;
  mode: string;
  active: boolean;
  created_at: string;
}

export default function StripeAdminPage() {
  const [accounts, setAccounts] = useState<StripeAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newMode, setNewMode] = useState<'test' | 'live'>('test');
  const [error, setError] = useState('');

  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editMode, setEditMode] = useState<'test' | 'live'>('test');
  const [editActive, setEditActive] = useState(true);
  const [editKey, setEditKey] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const fetchAccounts = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/integrations-accounts', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setAccounts(data.accounts || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAccounts();
  }, [token]);

  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) return;

    const res = await fetch('/api/admin/integrations-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: newName, secret_key: newKey, mode: newMode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Fehler');
      return;
    }
    setShowAdd(false);
    setNewName('');
    setNewKey('');
    fetchAccounts();
  };

  const deleteAccount = async (id: number) => {
    if (!confirm('Account wirklich löschen?')) return;
    if (!token) return;
    await fetch(`/api/admin/integrations-accounts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchAccounts();
  };

  const startEdit = (acc: StripeAccount) => {
    setEditId(acc.id);
    setEditName(acc.name);
    setEditMode(acc.mode as 'test' | 'live');
    setEditActive(acc.active);
    setEditKey('');
  };

  const saveEdit = async (id: number) => {
    if (!token) return;
    const body: any = { name: editName, mode: editMode, active: editActive };
    if (editKey.trim()) body.secret_key = editKey;
    const res = await fetch(`/api/admin/integrations-accounts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setEditId(null);
      fetchAccounts();
    }
  };

  const cancelEdit = () => setEditId(null);

  const syncAll = async () => {
    if (!token) return;
    await fetch('/api/stripe', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    alert('Sync gestartet — Daten werden im Hintergrund aktualisiert');
  };

  if (loading) return <div className="text-muted-foreground">Laden...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Stripe Accounts verwalten</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={syncAll} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Sync
          </Button>
          <Button onClick={() => setShowAdd(!showAdd)} className="gap-2">
            <Plus className="h-4 w-4" />
            Hinzufügen
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Neuer Stripe Account</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={addAccount} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="z.B. TradingSuite" required />
                </div>
                <div className="space-y-2">
                  <Label>Secret Key</Label>
                  <Input value={newKey} onChange={e => setNewKey(e.target.value)} placeholder="sk_live_..." required />
                </div>
                <div className="space-y-2">
                  <Label>Modus</Label>
                  <select value={newMode} onChange={e => setNewMode(e.target.value as any)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="test">Test</option>
                    <option value="live">Live</option>
                  </select>
                </div>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex gap-2">
                <Button type="submit">Speichern</Button>
                <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>Abbrechen</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Accounts ({accounts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">ID</th>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Modus</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Erstellt</th>
                  <th className="px-4 py-3 text-right font-medium">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {accounts.map(acc => (
                  <tr key={acc.id} className="hover:bg-muted/30">
                    {editId === acc.id ? (
                      <>
                        <td className="px-4 py-2">{acc.id}</td>
                        <td className="px-4 py-2"><Input size={20} value={editName} onChange={e => setEditName(e.target.value)} className="h-8 text-sm" /></td>
                        <td className="px-4 py-2">
                          <select value={editMode} onChange={e => setEditMode(e.target.value as any)} className="h-8 rounded border border-input bg-background px-2 text-sm">
                            <option value="test">TEST</option>
                            <option value="live">LIVE</option>
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)} className="rounded border-input" />
                            {editActive ? 'Aktiv' : 'Inaktiv'}
                          </label>
                        </td>
                        <td className="px-4 py-2"><Input size={30} value={editKey} onChange={e => setEditKey(e.target.value)} placeholder="Neuer Key (optional)" className="h-8 text-sm" /></td>
                        <td className="px-4 py-2 text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" className="text-green-500" onClick={() => saveEdit(acc.id)}><Check className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" className="text-destructive" onClick={cancelEdit}><X className="h-4 w-4" /></Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3">{acc.id}</td>
                        <td className="px-4 py-3 font-medium">{acc.name}</td>
                        <td className="px-4 py-3">
                          <Badge variant={acc.mode === 'live' ? 'default' : 'secondary'} className="text-xs">
                            {acc.mode === 'live' ? 'LIVE' : 'TEST'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {acc.active ? (
                            <span className="text-green-500 text-xs">● Aktiv</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">● Inaktiv</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{new Date(acc.created_at).toLocaleDateString('de-DE')}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => startEdit(acc)}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteAccount(acc.id)}><Trash2 className="h-4 w-4" /></Button>
                          </div>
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

      {/* Shopify Section */}
      <ShopifySection />
    </div>
  );
}

function ShopifySection() {
  const [shopifyShops, setShopifyShops] = useState<any[]>([]);
  const [shopInput, setShopInput] = useState('');
  const [shopifyLoading, setShopifyLoading] = useState(false);
  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  useEffect(() => {
    if (!token) return;
    fetch('/api/shopify/shops', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setShopifyShops(d.shops || []));
  }, [token]);

  const connectShopify = async () => {
    if (!shopInput || !token) return;
    setShopifyLoading(true);
    const res = await fetch(`/api/shopify/auth?shop=${encodeURIComponent(shopInput)}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (data.authUrl) {
      window.location.href = data.authUrl;
    }
    setShopifyLoading(false);
  };

  const disconnectShopify = async (shop: string) => {
    if (!token) return;
    await fetch(`/api/shopify/shops?shop=${encodeURIComponent(shop)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setShopifyShops(shopifyShops.filter(s => s.shop_domain !== shop));
  };

  const syncShopify = async () => {
    if (!token) return;
    setShopifyLoading(true);
    const res = await fetch('/api/shopify/sync', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (data.success) {
      alert(`${data.synced} Orders synchronisiert`);
      // Shops neu laden
      fetch('/api/shopify/shops', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(d => setShopifyShops(d.shops || []));
    }
    setShopifyLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Shopify Shops</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="meinshop.myshopify.com"
            value={shopInput}
            onChange={e => setShopInput(e.target.value)}
            className="max-w-sm"
          />
          <Button onClick={connectShopify} disabled={shopifyLoading}>
            {shopifyLoading ? 'Laden...' : 'Mit Shopify verbinden'}
          </Button>
          <Button variant="outline" onClick={syncShopify} disabled={shopifyLoading}>
            <RefreshCw className="h-4 w-4 mr-2" /> Sync
          </Button>
        </div>
        {shopifyShops.length > 0 && (
          <div className="rounded-md border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50"><tr><th className="px-4 py-3 text-left">Shop</th><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Verbunden</th><th className="px-4 py-3 text-right">Aktion</th></tr></thead>
              <tbody className="divide-y">
                {shopifyShops.map(s => (
                  <tr key={s.shop_domain} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{s.shop_domain}</td>
                    <td className="px-4 py-3">{s.shop_name || '-'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.connected_at ? new Date(s.connected_at).toLocaleDateString('de-DE') : '-'}</td>
                    <td className="px-4 py-3 text-right"><Button variant="ghost" size="sm" className="text-destructive" onClick={() => disconnectShopify(s.shop_domain)}><Trash2 className="h-4 w-4" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
