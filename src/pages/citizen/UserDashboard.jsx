import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  Wrench,
  PlusCircle,
  ScanSearch,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { getPublicReports, getUserReports } from '../../services/reportService';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { SeverityBadge, StatusBadge } from '../../components/common/Badges';
import { EmptyState } from '../../components/common/EmptyState';
import { SEVERITY_LEVELS, SEVERITY_META } from '../../config/constants';
import { formatDate, timeAgo } from '../../utils/sanitize';

const LazyPotholeMap = lazy(() =>
  import('../../components/map/PotholeMap').then((m) => ({ default: m.PotholeMap }))
);

export function UserDashboard() {
  const { user, profile } = useAuth();
  const [reports, setReports] = useState([]);
  const [publicReports, setPublicReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    Promise.all([getUserReports(user.id), getPublicReports().catch(() => [])])
      .then(([mine, pub]) => {
        setReports(mine);
        setPublicReports(pub);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  const stats = useMemo(() => {
    const total = reports.length;
    const pending = reports.filter((r) => ['Submitted', 'Under Review'].includes(r.report_status)).length;
    const verified = reports.filter((r) => ['Verified', 'Repair in Progress'].includes(r.report_status)).length;
    const repaired = reports.filter((r) => r.report_status === 'Resolved').length;
    return { total, pending, verified, repaired };
  }, [reports]);

  const severityData = useMemo(
    () =>
      SEVERITY_LEVELS.map((sev) => ({
        name: sev,
        value: reports.filter((r) => r.severity === sev).length,
        color: SEVERITY_META[sev].color,
      })).filter((d) => d.value > 0),
    [reports]
  );

  const recentReports = reports.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-navy-900 to-electric-800 p-6 text-white border-0">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-electric-200">
            Citizen Dashboard
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'Citizen'}
          </h1>
          <p className="mt-1 text-sm text-electric-100">
            Track your reported potholes, run AI road analysis, and monitor community repairs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/ai-detection" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20">
            <ScanSearch className="h-4 w-4" />
            AI Detection
          </Link>
          <Link to="/report" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-navy-900 hover:bg-slate-100">
            <PlusCircle className="h-4 w-4" />
            Report Pothole
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Reports', value: stats.total, icon: FileText, color: 'text-electric-600 bg-electric-50 dark:bg-electric-500/15 dark:text-electric-400' },
            { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-orange-600 bg-orange-50 dark:bg-orange-500/15 dark:text-orange-400' },
            { label: 'Verified Active', value: stats.verified, icon: CheckCircle2, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-400' },
            { label: 'Repaired Roads', value: stats.repaired, icon: Wrench, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">From your submitted records</p>
            </div>
          ))}
        </div>
      )}

      {/* Middle Grid: Recent Reports + Severity Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-navy-800">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Reports</h2>
            <Link to="/my-reports" className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentReports.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={MapPin}
                title="No reports yet"
                description="Submit your first road damage report with a photo and GPS coordinates to start tracking repairs."
                action={
                  <Link to="/report" className="btn-primary">
                    <PlusCircle className="h-4 w-4" />
                    Report a Pothole
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-navy-800">
              {recentReports.map((r) => (
                <Link
                  key={r.id}
                  to={`/reports/${r.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-navy-800/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {r.image_url ? (
                      <img src={r.image_url} alt={r.title} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-navy-800">
                        <MapPin className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {r.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{r.report_code}</span> • {timeAgo(r.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={r.severity} />
                    <StatusBadge status={r.report_status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Severity Distribution Chart */}
        <div className="card p-5">
          <h2 className="font-bold text-slate-900 dark:text-white">Severity Distribution</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Breakdown of your submitted reports</p>
          {severityData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-center text-xs text-slate-400">
              Submit reports to visualize severity breakdown.
            </div>
          ) : (
            <div className="mt-2 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {severityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Activity + Map Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="font-bold text-slate-900 dark:text-white">Recent Activity</h2>
          <ul className="mt-4 space-y-3">
            {recentReports.length === 0 ? (
              <li className="text-xs text-slate-500 dark:text-slate-400">
                Your recent submission and repair milestones will appear here.
              </li>
            ) : (
              recentReports.map((r) => (
                <li key={r.id} className="flex items-start gap-2.5 text-xs">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-electric-500" />
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      {r.report_code}: <span className="font-semibold">{r.report_status}</span>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Updated {formatDate(r.updated_at || r.created_at, true)}
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Community Map Preview</h2>
            <Link to="/map" className="text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">
              Full Map →
            </Link>
          </div>
          <Suspense
            fallback={<div className="flex h-60 items-center justify-center text-xs text-slate-500">Loading map...</div>}
          >
            <LazyPotholeMap reports={publicReports} height="250px" interactive={false} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
