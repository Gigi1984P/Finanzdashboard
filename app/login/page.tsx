'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const body = mode === 'login' ? { email, password } : { email, password, name };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Fehler');

      if (mode === 'login') {
        localStorage.setItem('fd_token', data.token);
        router.push('/');
      } else {
        setError('Registrierung erfolgreich – bitte anmelden');
        setMode('login');
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <>
      <header className="app-header">
        <h1><Link href="/">Finanzdashboard</Link></h1>
      </header>
      <main>
        <div className="login-container">
          <h2>{mode === 'login' ? 'Anmelden' : 'Registrieren'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>E-Mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Passwort</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            {mode === 'register' && (
              <div className="form-group">
                <label>Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} />
              </div>
            )}
            <button type="submit" className="btn-primary">{mode === 'login' ? 'Anmelden' : 'Registrieren'}</button>
          </form>
          {error && <p className="error-msg" style={{ color: error.includes('erfolgreich') ? 'var(--color-success)' : 'var(--color-danger)' }}>{error}</p>}
          <a className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Noch kein Konto? Registrieren' : 'Bereits registriert? Anmelden'}
          </a>
        </div>
      </main>
    </>
  );
}
