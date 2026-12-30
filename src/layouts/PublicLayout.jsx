import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { APP_NAME } from '../config/constants';

const NAV_LINKS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/bike-mode', label: 'Ride Monitor' },
  { to: '/map', label: 'Map' },
  { to: '/ai-detection', label: 'Photo Analysis' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-[#FFFFFF]/95 backdrop-blur-sm dark:border-stone-800 dark:bg-[#161412]/95">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Logo size="sm" />

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Navigation">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-zinc-100 text-[#1C1917] dark:bg-zinc-800 dark:text-white'
                        : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E4E0D8] text-zinc-600 hover:bg-zinc-100 dark:border-[#2E2A25] dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link to="/admin" className="btn-secondary whitespace-nowrap px-3 py-1.5 text-xs">
                    Admin
                  </Link>
                )}
                <Link to="/dashboard" className="btn-primary whitespace-nowrap px-3.5 py-1.5 text-xs">
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="whitespace-nowrap px-3 py-1.5 text-[13px] font-medium text-zinc-700 hover:text-[#1C1917] dark:text-zinc-300 dark:hover:text-white">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary whitespace-nowrap px-3.5 py-1.5 text-xs">
                  Create account
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E0D8] text-zinc-600 dark:border-[#2E2A25] dark:text-zinc-400"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E0D8] text-zinc-700 dark:border-[#2E2A25] dark:text-zinc-300"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[#E4E0D8] bg-white px-4 pb-4 pt-2 dark:border-[#2E2A25] dark:bg-[#161412] lg:hidden">
            <div className="flex flex-col gap-0.5">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-zinc-100 text-[#1C1917] dark:bg-zinc-800 dark:text-white'
                        : 'text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-[#E4E0D8] pt-3 dark:border-[#2E2A25]">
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
                      Sign in
                    </Link>
                    <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary">
                      Create account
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

      <footer className="border-t border-[#E4E0D8] bg-white dark:border-[#2E2A25] dark:bg-[#161412]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="space-y-3 md:col-span-2">
              <Logo size="sm" showTagline />
              <p className="max-w-sm text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                Road defect reporting, automated two-wheeler pothole detection, and verified repair
                tracking for safer city streets.
              </p>
            </div>
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Platform
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li><Link to="/bike-mode" className="hover:text-[#1C1917] dark:hover:text-white">Ride Monitor (Sensor ML)</Link></li>
                <li><Link to="/report" className="hover:text-[#1C1917] dark:hover:text-white">Report Road Damage</Link></li>
                <li><Link to="/ai-detection" className="hover:text-[#1C1917] dark:hover:text-white">Photo Analysis</Link></li>
                <li><Link to="/map" className="hover:text-[#1C1917] dark:hover:text-white">Community Road Map</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Documentation
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                <li><Link to="/about" className="hover:text-[#1C1917] dark:hover:text-white">About</Link></li>
                <li><Link to="/contact" className="hover:text-[#1C1917] dark:hover:text-white">Contact</Link></li>
                <li><Link to="/privacy" className="hover:text-[#1C1917] dark:hover:text-white">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#1C1917] dark:hover:text-white">Terms of Use</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#E4E0D8] pt-5 text-xs text-stone-500 dark:border-[#2E2A25] dark:text-stone-400 sm:flex-row">
            <p>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>

            <div className="flex items-center gap-3">
              <span className="font-medium text-stone-700 dark:text-stone-300">
                Built by Venkatesh
              </span>
              <span className="h-3.5 w-px bg-[#D8D3C9] dark:bg-[#3A342E]" aria-hidden="true" />
              <a
                href="https://github.com/venkatesh0999/roadguard-ai"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="RoadGuard GitHub Repository"
                title="GitHub Repository"
                className="text-stone-600 transition-colors hover:text-[#1B5E4A] dark:text-stone-400 dark:hover:text-[#4A967A]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/in/venkatesh-pillalamarri-8a5348378/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Venkatesh LinkedIn Profile"
                title="LinkedIn Profile"
                className="text-stone-600 transition-colors hover:text-[#1B5E4A] dark:text-stone-400 dark:hover:text-[#4A967A]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                </svg>
              </a>
            </div>

            <p className="font-mono text-[11px]">Map tiles © OpenStreetMap contributors</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
