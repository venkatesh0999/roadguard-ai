import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Sun, Moon, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { APP_NAME, APP_TAGLINE } from '../config/constants';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/map', label: 'Road Map' },
  { to: '/ai-detection', label: 'AI Detection' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg dark:border-navy-800 dark:bg-navy-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo size="md" />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-electric-50 text-electric-700 dark:bg-electric-500/15 dark:text-electric-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link to="/admin" className="btn-secondary whitespace-nowrap py-2 text-xs">
                    <ShieldCheck className="h-4 w-4 text-electric-600" />
                    Admin
                  </Link>
                )}
                <Link to="/dashboard" className="btn-primary whitespace-nowrap py-2 text-xs">
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary whitespace-nowrap py-2 text-xs">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary whitespace-nowrap py-2 text-xs">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 dark:border-navy-800 dark:bg-navy-950 lg:hidden">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-electric-50 text-electric-700 dark:bg-electric-500/15 dark:text-electric-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 dark:border-navy-800">
                {isAuthenticated ? (
                  <>
                    <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="btn-primary">
                      Open Dashboard
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setMenuOpen(false)} className="btn-secondary">
                        Admin Console
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary">
                      Sign In
                    </Link>
                    <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary">
                      Get Started Free
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-navy-950 text-slate-300 dark:border-navy-800">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="space-y-3 md:col-span-2">
              <Logo size="md" inverted showTagline />
              <p className="max-w-md text-sm text-slate-400">
                {APP_TAGLINE}. A 100% free and open-source civic road safety platform powered by
                React, OpenStreetMap, Supabase free tier, and browser-based TensorFlow.js.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Platform</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li><Link to="/report" className="hover:text-white">Report a Pothole</Link></li>
                <li><Link to="/ai-detection" className="hover:text-white">AI Detection</Link></li>
                <li><Link to="/map" className="hover:text-white">Interactive Road Map</Link></li>
                <li><Link to="/tracking" className="hover:text-white">Track Complaint</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Company & Legal</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li><Link to="/about" className="hover:text-white">About</Link></li>
                <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
                <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-white">Terms & Conditions</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-navy-800 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} {APP_NAME}. Built with zero-budget open-source technology.</p>
            <p>Map data © OpenStreetMap contributors</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
