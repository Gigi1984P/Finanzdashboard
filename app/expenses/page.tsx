'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, Plus, FileUp } from 'lucide-react';

// Tabulator CSS
import 'tabulator-tables/dist/css/tabulator.min.css';

interface Expense {
  id: number; date: string; description: string; category: string;
  account_name: string; amount: number; created_at: string;
}

export default function ExpensesPage() {
  const tableRef = useRef<HTMLDivElement>(null);
  const tabulatorRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein', date: new Date().toISOString().slice(0, 10) });
  const [dragActive, setDragActive] = useState(false);

  const token = typeof window !== 'undefined' ? localStorage.getItem('fd_token') : null;

  const initTable = async () => {
    if (!tableRef.current || tabulatorRef.current) return;
    
    const { TabulatorFull } = await import('tabulator-tables');
    
    const res = await fetch('/api/expenses', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    const expenses = data.expenses || [];
    setLoading(false);

    const t = new TabulatorFull(tableRef.current, {
      data: expenses,
      layout: 'fitColumns',
      responsiveLayout: 'hide',
      pagination: true,
      paginationSize: 20,
      paginationSizeSelector: [10, 20, 50, 100],
      movableColumns: true,
      columns: [
        { title: 'ID', field: 'id', width: 60, sorter: 'number', headerFilter: 'input' },
        { title: 'Datum', field: 'date', sorter: 'string', headerFilter: 'input', formatter: (cell: any) => new Date(cell.getValue()).toLocaleDateString('de-DE') },
        { title: 'Beschreibung', field: 'description', sorter: 'string', headerFilter: 'input', editor: 'input' },
        { title: 'Kategorie', field: 'category', sorter: 'string', headerFilter: 'select', headerFilterParams: { values: { sonstiges: 'Sonstiges', hosting: 'Hosting', software: 'Software', marketing: 'Marketing', personal: 'Personal', steuern: 'Steuern' } }, editor: 'select', editorParams: { values: ['sonstiges', 'hosting', 'software', 'marketing', 'personal', 'steuern'] } },
        { title: 'Account', field: 'account_name', sorter: 'string', headerFilter: 'input', editor: 'input' },
        { title: 'Betrag (€)', field: 'amount', sorter: 'number', headerFilter: 'input', hozAlign: 'right', formatter: 'money', formatterParams: { symbol: '€ ', decimal: ',', thousand: '.', precision: 2 }, editor: 'number' },
        { title: 'Aktion', formatter: () => '<button class="tab-del text-destructive text-xs px-2 py-1 rounded border border-destructive/30 hover:bg-destructive/10">Löschen</button>', width: 80, hozAlign: 'center', cellClick: async (_e: any, cell: any) => {
          const row = cell.getRow().getData();
          if (!confirm(`Ausgabe "${row.description}" löschen?`)) return;
          if (!token) return;
          await fetch(`/api/expenses/${row.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
          cell.getRow().delete();
        }},
      ],
    });

    tabulatorRef.current = t;
  };

  useEffect(() => {
    if (!token) return;
    initTable();
    return () => {
      if (tabulatorRef.current) { tabulatorRef.current.destroy(); tabulatorRef.current = null; }
    };
  }, [token]);

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.expense && tabulatorRef.current) {
      tabulatorRef.current.addRow(data.expense, true);
    }
    setShowAdd(false);
    setForm({ description: '', amount: '', category: 'sonstiges', account_name: 'allgemein', date: new Date().toISOString().slice(0, 10) });
  };

  const exportCSV = () => {
    if (!tabulatorRef.current) return;
    tabulatorRef.current.download('csv', `ausgaben-${new Date().toISOString().slice(0, 7)}.csv`, { delimiter: ';' });
  };

  const refreshTable = async () => {
    if (!tabulatorRef.current) return;
    const res = await fetch('/api/expenses', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    tabulatorRef.current.replaceData(data.expenses || []);
  };

  const handleFile = async (file: File) => {
    if (!token) return;
    const text = await file.text();
    const lines = text.split('\n').filter((l: string) => l.trim());
    const headers = lines[0].split(',').map((h: string) => h.trim().toLowerCase());
    
    const rows = lines.slice(1).map((line: string) => {
      const cols = line.split(',');
      const obj: any = {};
      headers.forEach((h: string, i: number) => obj[h] = cols[i]?.trim());
      return obj;
    }).filter((r: any) => r.description && r.amount);

    let added = 0;
    for (const row of rows) {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          description: row.description,
          amount: parseFloat(row.amount),
          category: row.category || 'sonstiges',
          account_name: row.account_name || 'allgemein',
          date: row.date || new Date().toISOString().slice(0, 10),
        }),
      });
      if (res.ok) added++;
    }

    await refreshTable();
    alert(`${added} Einträge importiert`);
  };

  const onDrag = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type === 'dragenter' || e.type === 'dragover'); };
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ausgaben</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1"><Download className="h-3 w-3" /> CSV Export</Button>
          <Button size="sm" onClick={() => setShowAdd(!showAdd)} className="gap-1"><Plus className="h-3 w-3" /> Neue</Button>
        </div>
      </div>

      {/* Upload Bereich */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/30'}`}
        onDragEnter={onDrag} onDragLeave={onDrag} onDragOver={onDrag} onDrop={onDrop}
      >
        <div className="flex flex-col items-center gap-2">
          <FileUp className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">CSV hierher ziehen oder <Label className="inline cursor-pointer text-primary hover:underline">
            <Input type="file" accept=".csv" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            Datei wählen
          </Label>
          </p>
          <p className="text-xs text-muted-foreground">Format: description,amount,category,account_name,date</p>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <Card>
          <CardHeader><CardTitle>Neue Ausgabe</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addExpense} className="grid gap-3 md:grid-cols-6">
              <div className="space-y-1 md:col-span-2"><Label className="text-xs">Beschreibung</Label><Input value={form.description} onChange={e => setForm({...form, description: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Betrag</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required /></div>
              <div className="space-y-1"><Label className="text-xs">Kategorie</Label>
                <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  {['sonstiges','hosting','software','marketing','personal','steuern'].map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Account</Label><Input value={form.account_name} onChange={e => setForm({...form, account_name: e.target.value})} /></div>
              <div className="space-y-1"><Label className="text-xs">Datum</Label><Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></div>
              <div className="flex items-end gap-2"><Button type="submit" size="sm">Speichern</Button><Button type="button" variant="ghost" size="sm" onClick={() => setShowAdd(false)}>Abbrechen</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tabulator Table */}
      {loading ? <div className="text-muted-foreground">Laden...</div> : (
        <Card>
          <CardHeader><CardTitle>Ausgabenliste</CardTitle></CardHeader>
          <CardContent>
            <div ref={tableRef} className="w-full"></div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
