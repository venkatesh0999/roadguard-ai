import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Activity,
  ScanSearch,
  Map,
  FileText,
  Radar,
  Bell,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { NotificationBell } from '../components/common/NotificationBell';
import { SupabaseNotice } from '../components/common/SupabaseNotice';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { useNotifications } from '../contexts/NotificationContext';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/bike-mode', label: 'Ride Monitor', icon: Activity },
  { to: '/report', label: 'Report Damage', icon: PlusCircle },
  { to: '/ai-detection', label: 'Photo Analysis', icon: ScanSearch },
  { to: '/map', label: 'Road Map', icon: Map },
  { to: '/my-reports', label: 'My Reports', icon: FileText },
  { to: '/tracking', label: 'Tracking', icon: Radar },
  { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Signed out.');
      navigate('/');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const renderSidebar = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800">
        <Logo to="/" size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 lg:hidden dark:hover:bg-zinc-800"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </span>
            {badge && unreadCount > 0 && (
              <span className="rounded bg-amber-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </NavLink>
        ))}

        {isAdmin && (
          <Link
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            className="mt-3 flex items-center gap-2.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-[13px] font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-white"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Admin Console</span>
          </Link>
        )}
      </nav>

      <div className="border-t border-zinc-200 p-2.5 dark:border-zinc-800">
        <div className="mb-1.5 flex items-center gap-2.5 rounded-md px-2.5 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900">
            {(profile?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
              {profile?.full_name || 'Citizen User'}
            </p>
            <p className="truncate font-mono text-[10px] text-zinc-500">
              {user?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] dark:bg-[#0B0D11]">
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#14171C] lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-64 max-w-[85vw] bg-white shadow-xl dark:bg-[#14171C]">
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-sm dark:border-zinc-800 dark:bg-[#14171C]/95 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-600 lg:hidden dark:border-zinc-700 dark:text-zinc-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link to="/report" className="btn-primary hidden px-3 py-1.5 text-xs sm:inline-flex">
              <PlusCircle className="h-3.5 w-3.5" />
              New Report
            </Link>
            <Link to="/bike-mode" className="btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex">
              <Activity className="h-3.5 w-3.5 text-amber-600" />
              Ride Monitor
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#14171C] dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl space-y-5">
            <SupabaseNotice compact />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
