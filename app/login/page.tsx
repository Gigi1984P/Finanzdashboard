'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
    <div className="flex h-screen items-center justify-center bg-background">
      <Card className="w-[400px]">
        <CardHeader>
          <CardTitle>{mode === 'login' ? 'Anmelden' : 'Registrieren'}</CardTitle>
          <CardDescription>
            {mode === 'login' ? 'Melde dich bei deinem Account an' : 'Erstelle einen neuen Account'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-Mail</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Passwort</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            {mode === 'register' && (
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" type="text" value={name} onChange={e => setName(e.target.value)} />
              </div>
            )}
            <Button type="submit" className="w-full">{mode === 'login' ? 'Anmelden' : 'Registrieren'}</Button>
          </form>
          {error && (
            <p className={`text-sm mt-3 text-center ${error.includes('erfolgreich') ? 'text-green-500' : 'text-destructive'}`}>
              {error}
            </p>
          )}
          <p className="text-sm text-center mt-4 text-muted-foreground cursor-pointer hover:text-primary" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Noch kein Konto? Registrieren' : 'Bereits registriert? Anmelden'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
