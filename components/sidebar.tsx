'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, Users, Calendar, LogOut, CreditCard, DollarSign, Receipt, Target, Banknote, Trophy, TrendingUp, Menu, X } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transaktionen', icon: Receipt },
  { href: '/expenses', label: 'Ausgaben', icon: DollarSign },
  { href: '/revolut', label: 'Revolut', icon: Banknote },
  { href: '/budget', label: 'Budget', icon: Target },
  { href: '/goals', label: 'Ziele', icon: Trophy },
  { href: '/marketing', label: 'ROI Tracker', icon: TrendingUp },
  { href: '/calendar', label: 'Kalender', icon: Calendar },
  { href: '/admin', label: 'Benutzerverwaltung', icon: Users, admin: true },
  { href: '/admin/integrations', label: 'Integrationen', icon: CreditCard, admin: true },
];

export function Sidebar({ user, open, setOpen }: { user: { name?: string; email: string; role?: string } | null; open: boolean; setOpen: (v: boolean) => void }) {
  const pathname = usePathname();
  const logout = () => { localStorage.removeItem('fd_token'); window.location.href = '/login'; };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed top-4 left-4 z-50 md:hidden flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-lg"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-border bg-card transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex h-16 items-center border-b border-border px-6">
          <span className="text-lg font-bold text-primary">Finanzdashboard</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navItems
            .filter(item => !item.admin || user?.role === 'admin')
            .map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="mb-3 flex items-center gap-3 px-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
              {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium">{user?.name || user?.email || 'Benutzer'}</span>
              {user?.role === 'admin' && <span className="text-xs text-muted-foreground">Admin</span>}
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Abmelden
          </Button>
        </div>
      </aside>
    </>
  );
}
