'use client';

import { useEffect, useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { useRouter } from 'next/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('fd_token');
    if (!token) { router.push('/login'); return; }

    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => {
        if (d.user?.role !== 'admin') {
          router.push('/');
          return;
        }
        setUser(d.user);
        setLoading(false);
      })
      .catch(() => { localStorage.removeItem('fd_token'); router.push('/login'); });
  }, [router]);

  if (loading) return <div className="flex h-screen items-center justify-center text-muted-foreground">Laden...</div>;

  return (
    <div className="flex min-h-screen">
      <Sidebar user={user} open={sidebarOpen} setOpen={setSidebarOpen} />
      <main className={`flex-1 transition-all duration-200 ${sidebarOpen ? 'ml-64' : 'ml-0 md:ml-64'} p-4 md:p-8`}>{children}</main>
    </div>
  );
}
