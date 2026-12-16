'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  HelpCircle,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  Receipt,
  RefreshCcw,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Ticket,
  Truck,
  UserCheck,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { setActiveBusiness } from '@/app/actions/finance';
import {
  roleHasPermission,
  type BusinessPermission,
  type BusinessRole,
} from '@/lib/permissions';
import { useTheme, type ThemeMode } from '@/components/theme/ThemeProvider';
import { CommandPalette, type CommandItem } from './CommandPalette';

export type DashboardSection =
  | 'Dashboard'
  | 'My Workspace'
  | 'Invoices'
  | 'Credit Notes'
  | 'Payments'
  | 'Receipts'
  | 'Refunds'
  | 'Expenses'
  | 'Quotations'
  | 'Sales Orders'
  | 'Customers'
  | 'Products & services'
  | 'Purchase Returns'
  | 'Inventory & Warehouses'
  | 'Reports'
  | 'AI Intelligence'
  | 'Notifications'
  | 'Users'
  | 'Audit'
  | 'Settings';

export interface ErpShellContext {
  user: {
    id?: string;
    name: string;
    email: string;
  };
  role: BusinessRole | 'platform_owner';
  isPlatformOwner?: boolean;
  activeBusiness: {
    id: string;
    name: string;
    currency: string;
    logoUrl?: string | null;
    city?: string | null;
    country?: string;
  } | null;
  businesses: Array<{
    id: string;
    name: string;
    currency: string;
    status: string;
  }>;
  alerts?: {
    overdueInvoices: number;
    draftInvoices: number;
    pendingRefunds: number;
    pendingPurchaseOrders: number;
  };
}

interface NavItemDef {
  key: string;
  label: string;
  icon: ReactNode;
  section?: DashboardSection;
  href?: string;
  permission?: BusinessPermission;
  platformOnly?: boolean;
  badgeCount?: number;
}

interface NavGroupDef {
  id: string;
  label: string;
  items: NavItemDef[];
}

function hasPerm(
  role: BusinessRole | 'platform_owner',
  permission?: BusinessPermission,
): boolean {
  if (!permission) return true;
  const effectiveRole: BusinessRole = role === 'platform_owner' ? 'owner' : role;
  return roleHasPermission(effectiveRole, permission);
}

function formatRoleName(role: BusinessRole | 'platform_owner'): string {
  if (role === 'platform_owner') return 'Platform Owner';
  return role
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--jt-teal-dark)] dark:text-[var(--jt-teal)]">
            {eyebrow}
          </div>
        )}
        <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground sm:text-[26px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function WorkspaceLayout({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}

export function ErpShell({
  context,
  activeKey,
  breadcrumbs,
  onSelectSection,
  extraCommands = [],
  children,
}: {
  context: ErpShellContext;
  activeKey: string;
  breadcrumbs?: Array<{ label: string; href?: string; onClick?: () => void }>;
  onSelectSection?: (section: DashboardSection) => void;
  extraCommands?: CommandItem[];
  children: ReactNode;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [switchingOrgId, setSwitchingOrgId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    finance: true,
    sales: true,
    procurement: true,
    inventory: true,
    serviceDesk: true,
    intelligence: true,
    admin: true,
  });

  const headerDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('jithub-sidebar-collapsed');
      if (saved === 'true') setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('jithub-sidebar-collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (headerDropdownRef.current && !headerDropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setHelpOpen(false);
        setThemeOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const alerts = context.alerts ?? {
    overdueInvoices: 0,
    draftInvoices: 0,
    pendingRefunds: 0,
    pendingPurchaseOrders: 0,
  };
  const totalAlertCount =
    alerts.overdueInvoices +
    alerts.pendingRefunds +
    alerts.pendingPurchaseOrders +
    alerts.draftInvoices;

  const businessId = context.activeBusiness?.id;

  const navGroups: NavGroupDef[] = useMemo(() => {
    const groups: NavGroupDef[] = [
      {
        id: 'overview',
        label: 'Overview',
        items: [
          {
            key: 'Dashboard',
            label: 'Executive Dashboard',
            icon: <LayoutDashboard className="h-4 w-4" />,
            section: 'Dashboard',
            href: '/',
            permission: 'reports.read',
          },
          {
            key: 'My Workspace',
            label: 'My Workspace',
            icon: <FolderKanban className="h-4 w-4" />,
            section: 'My Workspace',
            href: '/?section=My%20Workspace',
            permission: 'business.read',
            badgeCount: totalAlertCount > 0 ? totalAlertCount : undefined,
          },
        ],
      },
      {
        id: 'finance',
        label: 'Finance',
        items: [
          {
            key: 'Invoices',
            label: 'Invoices',
            icon: <FileText className="h-4 w-4" />,
            section: 'Invoices',
            href: '/?section=Invoices',
            permission: 'reports.read',
            badgeCount: alerts.overdueInvoices > 0 ? alerts.overdueInvoices : undefined,
          },
          {
            key: 'Credit Notes',
            label: 'Credit Notes',
            icon: <FileSpreadsheet className="h-4 w-4" />,
            section: 'Credit Notes',
            href: '/?section=Credit%20Notes',
            permission: 'reports.read',
          },
          {
            key: 'Payments',
            label: 'Payments',
            icon: <CreditCard className="h-4 w-4" />,
            section: 'Payments',
            href: '/?section=Payments',
            permission: 'payment.record',
          },
          {
            key: 'Receipts',
            label: 'Receipts',
            icon: <Receipt className="h-4 w-4" />,
            section: 'Receipts',
            href: '/?section=Receipts',
            permission: 'reports.read',
          },
          {
            key: 'Refunds',
            label: 'Refunds',
            icon: <RefreshCcw className="h-4 w-4" />,
            section: 'Refunds',
            href: '/?section=Refunds',
            permission: 'reports.read',
            badgeCount: alerts.pendingRefunds > 0 ? alerts.pendingRefunds : undefined,
          },
          {
            key: 'Expenses',
            label: 'Expenses',
            icon: <ShoppingBag className="h-4 w-4" />,
            section: 'Expenses',
            href: '/?section=Expenses',
            permission: 'expense.record',
          },
          {
            key: 'tax-rates',
            label: 'Tax Rates',
            icon: <Percent className="h-4 w-4" />,
            href: '/tax-rates',
            permission: 'tax.manage',
          },
        ],
      },
      {
        id: 'sales',
        label: 'Sales & CRM',
        items: [
          {
            key: 'Customers',
            label: 'Customers',
            icon: <Users className="h-4 w-4" />,
            section: 'Customers',
            href: '/?section=Customers',
            permission: 'reports.read',
          },
          {
            key: 'Quotations',
            label: 'Quotations',
            icon: <FileCheck2 className="h-4 w-4" />,
            section: 'Quotations',
            href: '/?section=Quotations',
            permission: 'reports.read',
          },
          {
            key: 'Sales Orders',
            label: 'Sales Orders',
            icon: <ShoppingCart className="h-4 w-4" />,
            section: 'Sales Orders',
            href: '/?section=Sales%20Orders',
            permission: 'reports.read',
          },
          {
            key: 'Products & services',
            label: 'Products & Catalogue',
            icon: <Package className="h-4 w-4" />,
            section: 'Products & services',
            href: '/?section=Products%20%26%20services',
            permission: 'reports.read',
          },
        ],
      },
      {
        id: 'procurement',
        label: 'Procurement',
        items: [
          {
            key: 'suppliers',
            label: 'Suppliers',
            icon: <Truck className="h-4 w-4" />,
            href: '/suppliers',
            permission: 'supplier.manage',
          },
          {
            key: 'purchase-orders',
            label: 'Purchase Orders',
            icon: <ClipboardCheck className="h-4 w-4" />,
            href: '/purchase-orders',
            permission: 'purchase_order.create',
            badgeCount:
              alerts.pendingPurchaseOrders > 0 ? alerts.pendingPurchaseOrders : undefined,
          },
          {
            key: 'goods-receipts',
            label: 'Goods Receipts',
            icon: <Package className="h-4 w-4" />,
            href: '/goods-receipts',
            permission: 'goods_receipt.receive',
          },
          {
            key: 'Purchase Returns',
            label: 'Purchase Returns',
            icon: <RotateCcw className="h-4 w-4" />,
            section: 'Purchase Returns',
            href: '/?section=Purchase%20Returns',
            permission: 'supplier.manage',
          },
        ],
      },
      {
        id: 'inventory',
        label: 'Inventory',
        items: [
          {
            key: 'Inventory & Warehouses',
            label: 'Warehouses & Valuation',
            icon: <Warehouse className="h-4 w-4" />,
            section: 'Inventory & Warehouses',
            href: '/?section=Inventory%20%26%20Warehouses',
            permission: 'reports.read',
          },
          {
            key: 'stock-movements',
            label: 'Stock Movements',
            icon: <ArrowLeftRight className="h-4 w-4" />,
            href: '/stock-movements',
            permission: 'stock.adjust',
          },
        ],
      },
      {
        id: 'serviceDesk',
        label: 'Service Desk',
        items: [
          {
            key: 'service-desk',
            label: 'Desk Overview',
            icon: <LifeBuoy className="h-4 w-4" />,
            href: '/service-desk',
            permission: 'service_ticket.read',
          },
          {
            key: 'service-desk-tickets',
            label: 'Tickets Queue',
            icon: <Ticket className="h-4 w-4" />,
            href: '/service-desk/tickets',
            permission: 'service_ticket.read',
          },
          {
            key: 'service-desk-clients',
            label: 'Portal Clients',
            icon: <UserCheck className="h-4 w-4" />,
            href: '/service-desk/clients',
            permission: 'service_ticket.read',
          },
          {
            key: 'service-desk-settings',
            label: 'SLA & Policies',
            icon: <SlidersHorizontal className="h-4 w-4" />,
            href: '/service-desk/settings',
            permission: 'business.settings',
          },
        ],
      },
      {
        id: 'intelligence',
        label: 'Reports & AI',
        items: [
          {
            key: 'Reports',
            label: 'Reports & Analytics',
            icon: <BarChart3 className="h-4 w-4" />,
            section: 'Reports',
            href: '/?section=Reports',
            permission: 'reports.read',
          },
          {
            key: 'AI Intelligence',
            label: 'AI Intelligence',
            icon: <Sparkles className="h-4 w-4" />,
            section: 'AI Intelligence',
            href: '/?section=AI%20Intelligence',
            permission: 'reports.read',
          },
        ],
      },
      {
        id: 'admin',
        label: 'Administration',
        items: [
          {
            key: 'Users',
            label: 'Team & Permissions',
            icon: <Users className="h-4 w-4" />,
            section: businessId ? undefined : 'Users',
            href: businessId ? `/business/members/${businessId}` : '/?section=Users',
            permission: 'membership.manage',
          },
          {
            key: 'Audit',
            label: 'Audit Trail',
            icon: <History className="h-4 w-4" />,
            section: 'Audit',
            href: '/?section=Audit',
            permission: 'audit.read',
          },
          {
            key: 'Settings',
            label: 'Organisation Settings',
            icon: <Settings className="h-4 w-4" />,
            section: 'Settings',
            href: '/?section=Settings',
            permission: 'business.settings',
          },
          {
            key: 'platform',
            label: 'Platform Control',
            icon: <Shield className="h-4 w-4" />,
            href: '/platform',
            platformOnly: true,
          },
        ],
      },
    ];

    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (item.platformOnly && !context.isPlatformOwner) return false;
          return hasPerm(context.role, item.permission);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [
    context.role,
    context.isPlatformOwner,
    businessId,
    totalAlertCount,
    alerts.overdueInvoices,
    alerts.pendingRefunds,
    alerts.pendingPurchaseOrders,
  ]);

  const handleNavClick = (item: NavItemDef) => {
    setMobileOpen(false);
    if (item.section && onSelectSection) {
      onSelectSection(item.section);
      return;
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleSwitchBusiness = async (targetId: string) => {
    if (targetId === context.activeBusiness?.id) {
      setOrgMenuOpen(false);
      return;
    }
    setSwitchingOrgId(targetId);
    try {
      await setActiveBusiness({ businessId: targetId });
      setOrgMenuOpen(false);
      router.refresh();
      window.location.reload();
    } catch {
      setSwitchingOrgId(null);
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    window.location.assign('/sign-in');
  };

  const commandItems: CommandItem[] = useMemo(() => {
    const navCommands: CommandItem[] = navGroups.flatMap((group) =>
      group.items.map((item) => ({
        id: `nav-${item.key}`,
        title: item.label,
        subtitle: group.label,
        group: 'Navigate Modules',
        keywords: `${group.label} ${item.label} ${item.key}`,
        icon: item.icon,
        onSelect: () => handleNavClick(item),
      })),
    );
    const themeCommands: CommandItem[] = [
      {
        id: 'theme-light',
        title: 'Switch to Light Theme',
        group: 'Preferences',
        icon: <Sun className="h-4 w-4" />,
        onSelect: () => setTheme('light'),
      },
      {
        id: 'theme-dark',
        title: 'Switch to Dark Theme',
        group: 'Preferences',
        icon: <Moon className="h-4 w-4" />,
        onSelect: () => setTheme('dark'),
      },
      {
        id: 'theme-system',
        title: 'Use System Theme',
        group: 'Preferences',
        icon: <Monitor className="h-4 w-4" />,
        onSelect: () => setTheme('system'),
      },
    ];
    return [...extraCommands, ...navCommands, ...themeCommands];
  }, [navGroups, extraCommands]);

  const userInitials = (context.user.name || context.user.email || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile / Tablet Scrim */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        aria-label="Primary ERP navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--sidebar-border)] bg-[var(--jt-nav)] text-[var(--jt-nav-text)] transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link
            href="/"
            onClick={() => {
              if (onSelectSection) {
                onSelectSection('Dashboard');
              }
            }}
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/10 font-heading text-sm font-bold text-[#5EEAD4]">
              J
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-heading text-sm font-bold tracking-wider text-white">
                  JITHUB<span className="text-[#2DD4BF]">-</span>TEQ
                </div>
                <div className="truncate text-[10px] font-medium text-[var(--jt-nav-muted)]">
                  Intelligent Business Mgt
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Organisation Switcher */}
        <div className="relative border-b border-white/10 p-3">
          <button
            type="button"
            onClick={() => setOrgMenuOpen((o) => !o)}
            title={context.activeBusiness?.name ?? 'Select Organisation'}
            className="flex w-full items-center gap-2.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-left transition-colors hover:bg-white/10"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[var(--jt-teal-dark)] text-xs font-bold text-white">
              {(context.activeBusiness?.name || 'J').charAt(0).toUpperCase()}
            </span>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-white">
                    {context.activeBusiness?.name ?? 'No Active Entity'}
                  </div>
                  <div className="truncate text-[10px] text-[var(--jt-nav-muted)]">
                    {context.activeBusiness?.currency ?? 'Multi-Tenant'} ·{' '}
                    {formatRoleName(context.role)}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--jt-nav-muted)]" />
              </>
            )}
          </button>

          {orgMenuOpen && (
            <div
              className={`absolute left-3 right-3 top-[calc(100%-4px)] z-50 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--jt-shadow-lg)] ${
                collapsed ? 'w-60 left-2 right-auto' : ''
              }`}
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Switch Organisation
              </div>
              <div className="max-h-52 space-y-0.5 overflow-y-auto">
                {context.businesses.map((biz) => {
                  const isActive = biz.id === context.activeBusiness?.id;
                  return (
                    <button
                      key={biz.id}
                      type="button"
                      disabled={switchingOrgId === biz.id}
                      onClick={() => handleSwitchBusiness(biz.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-accent font-semibold text-accent-foreground'
                          : 'hover:bg-muted'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate">{biz.name}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {biz.currency} · {biz.status}
                        </div>
                      </div>
                      {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--jt-teal)]" />}
                    </button>
                  );
                })}
              </div>
              {context.isPlatformOwner && (
                <Link
                  href="/platform"
                  onClick={() => setOrgMenuOpen(false)}
                  className="mt-1 flex items-center gap-2 border-t border-border px-2.5 py-2 text-xs font-medium text-[var(--jt-teal-dark)] hover:bg-muted dark:text-[var(--jt-teal)]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Platform Administration
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-3 overflow-y-auto px-2.5 py-3">
          {navGroups.map((group) => {
            const isExpanded = expandedGroups[group.id] !== false;
            return (
              <div key={group.id}>
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [group.id]: !isExpanded,
                      }))
                    }
                    className="mb-1 flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--jt-nav-muted)] hover:text-white"
                  >
                    <span>{group.label}</span>
                    <ChevronRight
                      className={`h-3 w-3 transition-transform ${
                        isExpanded ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                ) : (
                  <div className="my-1.5 border-t border-white/10" />
                )}

                {(collapsed || isExpanded) && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = activeKey === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleNavClick(item)}
                          title={collapsed ? item.label : undefined}
                          aria-current={active ? 'page' : undefined}
                          className={`group relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors ${
                            collapsed ? 'justify-center px-0' : ''
                          } ${
                            active
                              ? 'bg-[var(--jt-nav-active)] font-semibold text-white shadow-[inset_3px_0_0_#2DD4BF]'
                              : 'text-[var(--jt-nav-text)] hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <span
                            className={`shrink-0 ${
                              active
                                ? 'text-[#5EEAD4]'
                                : 'text-[var(--jt-nav-muted)] group-hover:text-white'
                            }`}
                          >
                            {item.icon}
                          </span>
                          {!collapsed && (
                            <>
                              <span className="flex-1 truncate">{item.label}</span>
                              {item.badgeCount !== undefined && item.badgeCount > 0 && (
                                <span className="tabular-nums rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#5EEAD4]">
                                  {item.badgeCount}
                                </span>
                              )}
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-white/10 p-2.5">
          <div className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-[#5EEAD4]">
                {userInitials}
              </span>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-white">
                    {context.user.name}
                  </div>
                  <div className="truncate text-[10px] text-[var(--jt-nav-muted)]">
                    {formatRoleName(context.role)}
                  </div>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded p-1.5 text-[var(--jt-nav-muted)] hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]'
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-9 w-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground lg:grid"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-xs sm:flex">
              <span className="truncate font-medium text-muted-foreground">
                {context.activeBusiness?.name ?? 'JITHUB-TEQ'}
              </span>
              {breadcrumbs?.map((bc, idx) => (
                <span key={idx} className="flex items-center gap-1.5 min-w-0">
                  <span className="text-border">/</span>
                  {bc.href ? (
                    <Link
                      href={bc.href}
                      className="truncate text-muted-foreground hover:text-foreground"
                    >
                      {bc.label}
                    </Link>
                  ) : bc.onClick ? (
                    <button
                      type="button"
                      onClick={bc.onClick}
                      className="truncate text-muted-foreground hover:text-foreground"
                    >
                      {bc.label}
                    </button>
                  ) : (
                    <span className="truncate font-semibold text-foreground">{bc.label}</span>
                  )}
                </span>
              ))}
            </nav>
          </div>

          {/* Right Utilities */}
          <div ref={headerDropdownRef} className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Search / Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:w-56 sm:justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search ERP...</span>
              </span>
              <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
                Ctrl+K
              </kbd>
            </button>

            {/* Notifications & Pending Approvals */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setHelpOpen(false);
                  setThemeOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications and pending approvals"
                className="relative grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
                {totalAlertCount > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--jt-accent-warm)] px-1 font-mono text-[9px] font-bold text-white">
                    {totalAlertCount > 9 ? '9+' : totalAlertCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-[var(--jt-shadow-lg)]">
                  <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                    <span className="text-xs font-semibold text-foreground">
                      Tasks & Pending Approvals
                    </span>
                    <span className="tabular-nums text-[11px] text-muted-foreground">
                      {totalAlertCount} open
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {alerts.overdueInvoices > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (onSelectSection) onSelectSection('Invoices');
                          else router.push('/?section=Invoices');
                        }}
                        className="flex w-full items-start gap-2.5 rounded-md p-2 text-left hover:bg-muted"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jt-danger-fg)]" />
                        <div>
                          <div className="font-medium text-foreground">
                            {alerts.overdueInvoices} overdue invoice
                            {alerts.overdueInvoices === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Review receivables and send payment reminders
                          </div>
                        </div>
                      </button>
                    )}
                    {alerts.pendingRefunds > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (onSelectSection) onSelectSection('Refunds');
                          else router.push('/?section=Refunds');
                        }}
                        className="flex w-full items-start gap-2.5 rounded-md p-2 text-left hover:bg-muted"
                      >
                        <RefreshCcw className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jt-warning-fg)]" />
                        <div>
                          <div className="font-medium text-foreground">
                            {alerts.pendingRefunds} pending refund approval
                            {alerts.pendingRefunds === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Awaiting finance authorization
                          </div>
                        </div>
                      </button>
                    )}
                    {alerts.pendingPurchaseOrders > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          router.push('/purchase-orders');
                        }}
                        className="flex w-full items-start gap-2.5 rounded-md p-2 text-left hover:bg-muted"
                      >
                        <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jt-info-fg)]" />
                        <div>
                          <div className="font-medium text-foreground">
                            {alerts.pendingPurchaseOrders} draft purchase order
                            {alerts.pendingPurchaseOrders === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Ready for review and approval
                          </div>
                        </div>
                      </button>
                    )}
                    {alerts.draftInvoices > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (onSelectSection) onSelectSection('Invoices');
                          else router.push('/?section=Invoices');
                        }}
                        className="flex w-full items-start gap-2.5 rounded-md p-2 text-left hover:bg-muted"
                      >
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div>
                          <div className="font-medium text-foreground">
                            {alerts.draftInvoices} draft invoice
                            {alerts.draftInvoices === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Complete and issue to customers
                          </div>
                        </div>
                      </button>
                    )}
                    {totalAlertCount === 0 && (
                      <div className="py-4 text-center text-muted-foreground">
                        All pending tasks and approvals are clear.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setThemeOpen((o) => !o);
                  setNotifOpen(false);
                  setHelpOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-label="Select theme mode"
                className="grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ThemeIcon className="h-4 w-4" />
              </button>
              {themeOpen && (
                <div className="absolute right-0 top-11 z-40 w-44 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--jt-shadow-lg)]">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Appearance
                  </div>
                  {(
                    [
                      { id: 'light', label: 'Light mode', Icon: Sun },
                      { id: 'dark', label: 'Dark mode', Icon: Moon },
                      { id: 'system', label: 'System default', Icon: Monitor },
                    ] as Array<{ id: ThemeMode; label: string; Icon: typeof Sun }>
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setTheme(id);
                        setThemeOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs ${
                        theme === id
                          ? 'bg-accent font-semibold text-accent-foreground'
                          : 'hover:bg-muted'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </span>
                      {theme === id && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Help Centre */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setHelpOpen((o) => !o);
                  setNotifOpen(false);
                  setThemeOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-label="Help centre"
                className="grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              {helpOpen && (
                <div className="absolute right-0 top-11 z-40 w-72 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-[var(--jt-shadow-lg)]">
                  <div className="mb-2 border-b border-border pb-2 text-xs font-semibold text-foreground">
                    JITHUB-TEQ Help Centre
                  </div>
                  <div className="space-y-2.5 text-xs text-muted-foreground">
                    <div>
                      <div className="font-medium text-foreground">Quick Navigation</div>
                      <p className="mt-0.5 text-[11px]">
                        Press <kbd className="rounded border border-border px-1 font-mono">Ctrl+K</kbd> or{' '}
                        <kbd className="rounded border border-border px-1 font-mono">⌘K</kbd> anywhere to jump across ERP modules.
                      </p>
                    </div>
                    <div>
                      <div className="font-medium text-foreground">Tenant & Role Scope</div>
                      <p className="mt-0.5 text-[11px]">
                        Signed in as <strong>{formatRoleName(context.role)}</strong> in{' '}
                        <strong>{context.activeBusiness?.name ?? 'Active Entity'}</strong>.
                      </p>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Link
                        href="/service-desk"
                        onClick={() => setHelpOpen(false)}
                        className="inline-flex items-center gap-1 font-medium text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                      >
                        <LifeBuoy className="h-3.5 w-3.5" />
                        Service Desk
                      </Link>
                      <span className="text-border">·</span>
                      <Link
                        href="/portal"
                        onClick={() => setHelpOpen(false)}
                        className="inline-flex items-center gap-1 font-medium text-[var(--jt-teal-dark)] hover:underline dark:text-[var(--jt-teal)]"
                      >
                        Client Portal
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                  setHelpOpen(false);
                  setThemeOpen(false);
                }}
                aria-label="User account menu"
                className="flex h-9 items-center gap-2 rounded-md border border-border bg-card pl-1.5 pr-2.5 text-xs hover:bg-muted"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--jt-forest)] text-[11px] font-semibold text-white">
                  {userInitials}
                </span>
                <span className="hidden max-w-[120px] truncate font-medium text-foreground md:inline">
                  {context.user.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-11 z-40 w-60 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--jt-shadow-lg)]">
                  <div className="border-b border-border px-2.5 py-2">
                    <div className="truncate text-xs font-semibold text-foreground">
                      {context.user.name}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {context.user.email}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[var(--jt-teal-dark)] dark:text-[var(--jt-teal)]">
                      <Activity className="h-3 w-3" />
                      {formatRoleName(context.role)}
                    </div>
                  </div>
                  <div className="py-1">
                    {hasPerm(context.role, 'business.settings') && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          if (onSelectSection) onSelectSection('Settings');
                          else router.push('/?section=Settings');
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs hover:bg-muted"
                      >
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                        Organisation Settings
                      </button>
                    )}
                    {hasPerm(context.role, 'membership.manage') && businessId && (
                      <Link
                        href={`/business/members/${businessId}`}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs hover:bg-muted"
                      >
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        Team & Roles
                      </Link>
                    )}
                    {context.isPlatformOwner && (
                      <Link
                        href="/platform"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs hover:bg-muted"
                      >
                        <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                        Platform Console
                      </Link>
                    )}
                  </div>
                  <div className="border-t border-border pt-1">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-[var(--jt-danger-fg)] hover:bg-[var(--jt-danger-bg)]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1">{children}</main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        items={commandItems}
      />
    </div>
  );
}
