'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { router.push('/login'); return; }

    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => setUser(d.user))
      .catch(() => { localStorage.removeItem('fd_token'); router.push('/login'); });

    fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { setPortfolios(d.portfolios || []); setLoading(false); });
  }, [router]);

  const total = portfolios.reduce((s, p) => s + parseFloat(p.amount) * parseFloat(p.current_price), 0);

  const logout = () => { localStorage.removeItem('fd_token'); router.push('/login'); };

  if (loading) return <div className="loading">Laden...</div>;

  return (
    <>
      <header className="app-header">
        <h1>Finanzdashboard</h1>
        <nav>
          <Link href="/" className="active">Dashboard</Link>
          <Link href="/transactions">Transaktionen</Link>
          <Link href="/calendar">Kalender</Link>
          <span className="user-info">{user?.name || user?.email}</span>
          <button onClick={logout} className="logout-btn">Abmelden</button>
        </nav>
      </header>
      <main>
        <div className="dashboard-view">
          <div className="kpi-cards">
            <div className="kpi">
              <span className="kpi-label">Gesamtwert</span>
              <span className="kpi-value">€ {total.toLocaleString('de-DE', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">Depots</span>
              <span className="kpi-value">{portfolios.length}</span>
            </div>
          </div>
          <div className="portfolio-table">
            <h2>Portfolios</h2>
            <table>
              <thead>
                <tr><th>Name</th><th>Symbol</th><th>Menge</th><th>Ø Kauf</th><th>Aktuell</th><th>Wert</th></tr>
              </thead>
              <tbody>
                {portfolios.map(p => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.symbol}</td>
                    <td>{parseFloat(p.amount).toFixed(8)}</td>
                    <td>{parseFloat(p.avg_price).toFixed(2)} {p.currency}</td>
                    <td>{parseFloat(p.current_price).toFixed(2)} {p.currency}</td>
                    <td>{(parseFloat(p.amount) * parseFloat(p.current_price)).toLocaleString('de-DE', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </>
  );
}
