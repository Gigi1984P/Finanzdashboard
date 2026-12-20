'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function CalendarPage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { router.push('/login'); return; }
  }, [router]);

  const logout = () => { localStorage.removeItem('fd_token'); router.push('/login'); };

  return (
    <>
      <header className="app-header">
        <h1>Finanzdashboard</h1>
        <nav>
          <Link href="/">Dashboard</Link>
          <Link href="/transactions">Transaktionen</Link>
          <Link href="/calendar" className="active">Kalender</Link>
          <button onClick={logout} className="logout-btn">Abmelden</button>
        </nav>
      </header>
      <main>
        <div className="calendar-view">
          <h2>Kalender</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>Kalender-Funktion wird mit CalendarJS integriert.</p>
        </div>
      </main>
    </>
  );
}
