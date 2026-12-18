'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { NAVIGATION_CONFIG, NAVIGATION_STRUCTURE } from './NavigationConfig';
import type { NavigationItem } from './NavigationConfig';
import {
  LayoutDashboard,
  FileText,
  CreditCard,
  ReceiptText,
  Users,
  Building2,
  ClipboardList,
  Package,
  WalletCards,
  Activity,
  Bell,
  ShieldCheck,
  FileClock,
  Settings2,
  Menu,
  X,
  ChevronRight,
  Search,
  Mail,
  DollarSign,
  Box,
  Brain,
  BriefcaseBusiness,
  Headset,
  Grid,
  LogOut,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const ICON_MAP: Record<string, typeof LayoutDashboard> = {
  LayoutDashboard,
  FileText,
  CreditCard,
  ReceiptText,
  Users,
  Building2,
  ClipboardList,
  Package,
  WalletCards,
  Activity,
  Bell,
  ShieldCheck,
  FileClock,
  Settings2,
  Mail,
  DollarSign,
  Box,
  Brain,
  BriefcaseBusiness,
  Headset,
  Grid,
};

interface MobileSidebarNavProps {
  user: { name: string; email: string };
  data: any;
  items?: NavigationItem[];
  badgeCounts?: Record<string, number>;
  onSearchOpen?: () => void;
  className?: string;
}

export function MobileSidebarNav({
  user,
  data,
  items,
  badgeCounts = {},
  onSearchOpen,
  className,
}: MobileSidebarNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const sidebarRef = useRef<HTMLElement>(null);

  const itemsToRender = items ?? NAVIGATION_CONFIG;

  // Group items by their group property
  const groupedItems = itemsToRender.reduce((acc, item) => {
    const group = item.group;
    if (!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {} as Record<string, NavigationItem[]>);

  // Close sidebar on route change
  useEffect(() => {
    setIsOpen(false);
    setExpandedGroups([]);
  }, [pathname]);

  // Close sidebar on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Prevent body scroll when sidebar is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const toggleGroup = (group: string) => {
    setExpandedGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/');
  };

  const handleNavigation = (href: string) => {
    router.push(href);
    setIsOpen(false);
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/sign-out', { method: 'POST' });
      router.push('/sign-in');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          'fixed top-4 left-4 z-30 flex h-10 w-10 items-center justify-center rounded-lg bg-card border border-border shadow-md lg:hidden',
          className
        )}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sliding Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            ref={sidebarRef}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.3, ease: 'easeInOut' }}
            className="fixed left-0 top-0 z-50 flex h-screen w-72 flex-col bg-slate-950 text-white shadow-2xl lg:hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 p-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-jt-teal text-white font-bold">
                  J
                </div>
                <span className="text-lg font-semibold">JITHUB-TEQ</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* User Info */}
            <div className="border-b border-slate-800 p-4">
              <p className="text-sm font-medium text-white">{user.name}</p>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>

            {/* Search Button */}
            {onSearchOpen && (
              <div className="border-b border-slate-800 p-4">
                <button
                  onClick={() => {
                    onSearchOpen();
                    setIsOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  <Search className="h-4 w-4" />
                  Search navigation...
                </button>
              </div>
            )}

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-4">
              <div className="space-y-6">
                {Object.entries(groupedItems).map(([group, groupItems]) => {
                  const isExpanded = expandedGroups.includes(group);
                  const groupLabel = NAVIGATION_STRUCTURE.groupLabels[group as keyof typeof NAVIGATION_STRUCTURE.groupLabels] || group;

                  return (
                    <div key={group}>
                      <button
                        onClick={() => toggleGroup(group)}
                        className="mb-2 flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-300 transition-colors"
                      >
                        <span>{groupLabel}</span>
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 transition-transform',
                            isExpanded && 'rotate-90'
                          )}
                        />
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-1 overflow-hidden"
                          >
                            {groupItems.map((item) => {
                              const Icon = ICON_MAP[item.icon];
                              const active = isActive(item.href);
                              const badgeCount = badgeCounts[item.id];

                              if (!Icon) {
                                console.warn(`Icon not found: ${item.icon}`);
                                return null;
                              }

                              return (
                                <button
                                  key={item.id}
                                  onClick={() => handleNavigation(item.href)}
                                  className={cn(
                                    'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                                    active
                                      ? 'bg-jt-teal text-white'
                                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                  )}
                                >
                                  <Icon className="h-4 w-4 flex-shrink-0" />
                                  <span className="flex-1 text-left">{item.label}</span>
                                  {badgeCount && badgeCount > 0 && (
                                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-medium text-white">
                                      {badgeCount > 99 ? '99+' : badgeCount}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </nav>

            {/* Footer */}
            <div className="border-t border-slate-800 p-4">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}