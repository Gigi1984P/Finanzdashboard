'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trash2, RefreshCw, Plus } from 'lucide-react';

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

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const fetchAccounts = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/stripe-accounts', { headers: { Authorization: `Bearer ${token}` } });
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

    const res = await fetch('/api/admin/stripe-accounts', {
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
    await fetch(`/api/admin/stripe-accounts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchAccounts();
  };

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
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteAccount(acc.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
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
