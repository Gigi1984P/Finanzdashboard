'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/sidebar';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const publicPaths = ['/login'];
  const isPublic = publicPaths.includes(pathname);

  useEffect(() => {
    if (isPublic) { setLoading(false); return; }

    const token = localStorage.getItem('fd_token');
    if (!token) { router.push('/login'); return; }

    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { setUser(d.user); setLoading(false); })
      .catch(() => { localStorage.removeItem('fd_token'); router.push('/login'); });
  }, [pathname, router, isPublic]);

  if (isPublic) return <>{children}</>;
  if (loading) return <div className="flex h-screen items-center justify-center text-muted-foreground">Laden...</div>;

  return (
    <div className="flex">
      <Sidebar user={user} />
      <main className="ml-64 flex-1 p-8">{children}</main>
    </div>
  );
}
