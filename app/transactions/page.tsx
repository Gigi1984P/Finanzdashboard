'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function TransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { router.push('/login'); return; }
    fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { setTransactions(d.transactions || []); setLoading(false); });
  }, [router]);

  const logout = () => { localStorage.removeItem('fd_token'); router.push('/login'); };

  if (loading) return <div className="loading">Laden...</div>;

  return (
    <>
      <header className="app-header">
        <h1>Finanzdashboard</h1>
        <nav>
          <Link href="/">Dashboard</Link>
          <Link href="/transactions" className="active">Transaktionen</Link>
          <Link href="/calendar">Kalender</Link>
          <button onClick={logout} className="logout-btn">Abmelden</button>
        </nav>
      </header>
      <main>
        <div className="transactions-view">
          <h2>Transaktionen</h2>
          {transactions.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>Noch keine Transaktionen</p>
          ) : (
            <table>
              <thead>
                <tr><th>Datum</th><th>Typ</th><th>Symbol</th><th>Menge</th><th>Kurs</th><th>Gesamt</th></tr>
              </thead>
              <tbody>
                {transactions.map((t: any) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td>{t.type}</td>
                    <td>{t.symbol}</td>
                    <td>{parseFloat(t.amount).toFixed(8)}</td>
                    <td>{parseFloat(t.price).toFixed(2)}</td>
                    <td>{parseFloat(t.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </>
  );
}
