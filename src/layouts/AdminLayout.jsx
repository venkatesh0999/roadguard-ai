import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Clock,
  CheckCircle2,
  Wrench,
  Map,
  BarChart3,
  Users,
  Settings,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { SupabaseNotice } from '../components/common/SupabaseNotice';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/reports', label: 'All Reports', icon: ClipboardList },
  { to: '/admin/reports?status=pending', label: 'Pending Review', icon: Clock },
  { to: '/admin/reports?status=Verified', label: 'Verified', icon: CheckCircle2 },
  { to: '/admin/repairs', label: 'Repairs', icon: Wrench },
  { to: '/map', label: 'Map View', icon: Map },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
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
    <div className="flex h-full flex-col border-r border-stone-200 bg-white text-stone-800 dark:border-stone-800 dark:bg-[#1F1C19] dark:text-stone-200">
      <div className="flex h-14 items-center justify-between border-b border-stone-200 px-4 dark:border-stone-800">
        <Logo to="/admin" size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-md p-1 text-stone-500 hover:text-stone-900 lg:hidden dark:text-stone-400 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-4 pt-4">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1B5E4A] dark:text-[#4A967A]">
          Operations Console
        </p>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                isActive && !to.includes('?')
                  ? 'bg-[#1B5E4A] text-white'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="space-y-0.5 border-t border-stone-200 p-2.5 dark:border-stone-800">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Citizen View</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#B91C1C] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F5F1] dark:bg-[#161412]">
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-64 max-w-[85vw]">{renderSidebar()}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E4E0D8] bg-white/95 px-4 backdrop-blur-sm dark:border-[#2E2A25] dark:bg-[#1F1C19]/95 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E0D8] text-zinc-600 lg:hidden dark:border-zinc-700 dark:text-zinc-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs font-medium uppercase tracking-wider text-zinc-500">
              RoadGuard / Admin
            </span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E0D8] bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#1F1C19] dark:text-zinc-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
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
