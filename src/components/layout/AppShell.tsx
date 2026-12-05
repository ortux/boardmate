import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useBoardMate } from '../../context/BoardMateContext.tsx';
import { cn } from '../../lib/utils.ts';
import { Button } from '../ui/Primitives.tsx';

export type AppRoute =
  | '/'
  | '/register'
  | '/login'
  | '/onboarding'
  | '/dashboard'
  | '/exams'
  | '/important-dates'
  | '/subjects'
  | '/chapters'
  | '/timeline'
  | '/study-plan'
  | '/calendar'
  | '/analytics'
  | '/notifications'
  | '/settings'
  | `/exams/${string}`;

interface AppShellProps {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  route: AppRoute;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<AppShellProps> = ({
  route,
  navigate,
  title,
  actions,
  children,
}) => {
  const { user, profile, mode, isOnline, pendingSyncCount, resolvedDark, setTheme, notifications, logout } =
    useBoardMate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navGroups: Array<{ heading: string; items: NavItem[] }> = [
    {
      heading: 'Overview',
      items: [
        { label: 'Dashboard', route: '/dashboard', icon: LayoutDashboard },
        { label: "Today's Study Plan", route: '/study-plan', icon: ClipboardList },
        { label: 'Analytics', route: '/analytics', icon: BarChart3 },
      ],
    },
    {
      heading: 'Schedule',
      items: [
        { label: 'Examinations', route: '/exams', icon: CalendarClock },
        { label: 'Important Dates', route: '/important-dates', icon: Clock },
        { label: 'Calendar', route: '/calendar', icon: Calendar },
      ],
    },
    {
      heading: 'Preparation',
      items: [
        { label: 'Subjects', route: '/subjects', icon: BookOpen },
        { label: 'Chapter Manager', route: '/chapters', icon: CheckSquare },
        { label: 'Prep Timeline', route: '/timeline', icon: Clock },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', route: '/notifications', icon: Bell, badge: unreadCount },
        { label: 'Profile & Settings', route: '/settings', icon: Settings },
      ],
    },
  ];

  const isRouteActive = (itemRoute: AppRoute) => {
    if (itemRoute === '/exams' && route.startsWith('/exams/')) return true;
    return route === itemRoute;
  };

  const handleNav = (target: AppRoute) => {
    navigate(target);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0A0A0A] border-r border-neutral-200 dark:border-neutral-800">
      <div className="flex h-14 items-center justify-between px-5 border-b border-neutral-200 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => handleNav('/dashboard')}
          className="font-display text-lg font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] whitespace-nowrap cursor-pointer"
        >
          BoardMate
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.heading}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
              {group.heading}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.route);
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-[#0A0A0A] text-white dark:bg-[#FAFAFA] dark:text-[#0A0A0A]'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-[#0A0A0A] dark:hover:text-white'
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span
                        className={cn(
                          'font-mono text-xs font-semibold tabular-nums',
                          active
                            ? 'text-white dark:text-[#0A0A0A]'
                            : 'text-[#0A0A0A] dark:text-white'
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
        <div className="px-2.5 py-1.5">
          <div className="truncate text-sm font-medium text-[#0A0A0A] dark:text-[#FAFAFA]">
            {user?.name || 'Student'}
          </div>
          <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
            {profile ? `${profile.board} · Class ${profile.classLevel}` : user?.email}
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-[#0A0A0A] dark:hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{mode === 'demo' ? 'Exit Demo Mode' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-[#FAFAFA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-lg p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-neutral-400 dark:text-neutral-500 whitespace-nowrap">
                BoardMate
              </span>
              <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700">/</span>
              <h1 className="font-display font-semibold text-[#0A0A0A] dark:text-[#FAFAFA] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}
            <button
              type="button"
              onClick={() => setTheme(resolvedDark ? 'light' : 'dark')}
              aria-label="Toggle color theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121214] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
            >
              {resolvedDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mode === 'demo' && (
          <div className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-100/70 dark:bg-neutral-900/60 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-300">
            <span>
              Local Demo Workspace — changes are saved in browser storage and separate from cloud accounts.
            </span>
            <Button size="sm" variant="secondary" onClick={() => navigate('/register')}>
              Create Permanent Account
            </Button>
          </div>
        )}

        {!isOnline && (
          <div className="border-b border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 px-4 sm:px-6 lg:px-8 py-2 text-xs text-neutral-800 dark:text-neutral-200">
            You are currently offline. Viewing cached preparation data
            {pendingSyncCount > 0 ? ` · ${pendingSyncCount} change(s) queued to sync.` : '.'}
          </div>
        )}

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
