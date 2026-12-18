'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { LifeBuoy, LogOut, Monitor, Moon, Sun, Ticket } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useTheme, type ThemeMode } from '@/components/theme/ThemeProvider';

export function PortalShell({
  activeTab,
  children,
}: {
  activeTab: 'overview' | 'tickets';
  children: ReactNode;
}) {
  const { theme, setTheme } = useTheme();

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(theme);
    setTheme(order[(idx + 1) % order.length]);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[var(--jt-nav)] text-white">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/portal" className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/20 bg-white/10 font-heading text-sm font-bold text-[#5EEAD4]">
                J
              </span>
              <div>
                <div className="font-heading text-sm font-bold tracking-wider">
                  JITHUB<span className="text-[#2DD4BF]">-</span>TEQ
                </div>
                <div className="text-[10px] text-[var(--jt-nav-muted)]">Client Support Portal</div>
              </div>
            </Link>

            <nav aria-label="Client portal navigation" className="flex items-center gap-1">
              <Link
                href="/portal"
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'overview'
                    ? 'bg-[var(--jt-nav-active)] text-white'
                    : 'text-[var(--jt-nav-text)] hover:bg-white/10'
                }`}
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                Overview
              </Link>
              <Link
                href="/portal/tickets"
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'tickets'
                    ? 'bg-[var(--jt-nav-active)] text-white'
                    : 'text-[var(--jt-nav-text)] hover:bg-white/10'
                }`}
              >
                <Ticket className="h-3.5 w-3.5" />
                Service Requests
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${theme}`}
              aria-label="Toggle theme"
              className="grid h-8 w-8 place-items-center rounded-md border border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <ThemeIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={async () => {
                await authClient.signOut();
                window.location.assign('/sign-in');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-white/90 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
