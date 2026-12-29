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
  ShieldCheck,
} from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { SupabaseNotice } from '../components/common/SupabaseNotice';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/reports', label: 'All Reports', icon: ClipboardList },
  { to: '/admin/reports?status=pending', label: 'Pending Reports', icon: Clock },
  { to: '/admin/reports?status=Verified', label: 'Verified Reports', icon: CheckCircle2 },
  { to: '/admin/repairs', label: 'Repair Management', icon: Wrench },
  { to: '/map', label: 'Interactive Map', icon: Map },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/users', label: 'User Management', icon: Users },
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
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
        <div className="flex items-center gap-2">
          <Logo to="/admin" size="sm" inverted />
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-3 mt-4 flex items-center gap-2 rounded-xl border border-electric-500/30 bg-electric-500/10 px-3 py-2 text-xs font-semibold text-electric-300">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>Administrator Console</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive && !to.includes('?')
                  ? 'bg-electric-600 text-white'
                  : 'text-slate-300 hover:bg-navy-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-navy-800 p-3">
        <Link
          to="/dashboard"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 hover:bg-navy-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Citizen Dashboard</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-navy-950">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] shadow-2xl">{renderSidebar()}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 lg:hidden dark:border-navy-700 dark:text-slate-300"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              RoadGuard AI — Operations Center
            </h1>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl space-y-5">
            <SupabaseNotice compact />
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
