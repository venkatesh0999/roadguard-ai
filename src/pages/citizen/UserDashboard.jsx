import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, ArrowRight, MapPin, Activity } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { getPublicReports, getUserReports } from '../../services/reportService';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { SeverityBadge, StatusBadge } from '../../components/common/Badges';
import { EmptyState } from '../../components/common/EmptyState';
import { SEVERITY_LEVELS, SEVERITY_META } from '../../config/constants';
import { timeAgo } from '../../utils/sanitize';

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

  const stats = useMemo(
    () => ({
      total: reports.length,
      pending: reports.filter((r) => ['Submitted', 'Under Review'].includes(r.report_status)).length,
      active: reports.filter((r) => ['Verified', 'Repair in Progress'].includes(r.report_status)).length,
      resolved: reports.filter((r) => r.report_status === 'Resolved').length,
    }),
    [reports]
  );

  const severityData = useMemo(
    () =>
      SEVERITY_LEVELS.map((sev) => ({
        name: sev,
        value: reports.filter((r) => r.severity === sev).length,
        color: SEVERITY_META[sev].color,
      })).filter((d) => d.value > 0),
    [reports]
  );

  const recentReports = reports.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Neat Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5 dark:border-stone-800">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Overview</p>
          <h1 className="mt-0.5 text-2xl font-bold text-stone-900 dark:text-stone-100">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'Citizen'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/bike-mode" className="btn-secondary py-2 text-xs">
            <Activity className="h-3.5 w-3.5 text-[#B45309]" />
            Ride Monitor
          </Link>
          <Link to="/report" className="btn-primary py-2 text-xs">
            <PlusCircle className="h-3.5 w-3.5" />
            Report Road Damage
          </Link>
        </div>
      </div>

      {/* Clean Unified KPI Strip */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 divide-x divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-[#1F1C19] lg:grid-cols-4 lg:divide-y-0">
          {[
            { label: 'Total Reports', value: stats.total, hint: 'Submitted by you' },
            { label: 'Awaiting Review', value: stats.pending, hint: 'Submitted or reviewing' },
            { label: 'In Progress', value: stats.active, hint: 'Verified or repairing' },
            { label: 'Resolved', value: stats.resolved, hint: 'Completed repairs', accent: true },
          ].map((item) => (
            <div key={item.label} className="p-5">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{item.label}</p>
              <p
                className={`mt-2 text-3xl font-bold tabular-nums ${
                  item.accent ? 'text-[#1B5E4A] dark:text-[#4A967A]' : 'text-stone-900 dark:text-stone-100'
                }`}
              >
                {item.value}
              </p>
              <p className="mt-1 text-[11px] text-stone-400">{item.hint}</p>
            </div>
          ))}
        </div>
      )}

      {/* Main Content: Recent Reports + Severity Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Recent Reports</h2>
            <Link
              to="/my-reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E4A] hover:underline dark:text-[#4A967A]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentReports.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={MapPin}
                title="No reports yet"
                description="Upload a road photo and the built-in detector will highlight damage and auto-fill the details for you."
                action={
                  <Link to="/report" className="btn-primary text-xs">
                    <PlusCircle className="h-3.5 w-3.5" />
                    Submit First Report
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {recentReports.map((r) => (
                <Link
                  key={r.id}
                  to={`/reports/${r.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {r.image_url ? (
                      <img src={r.image_url} alt={r.title} className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-400 dark:bg-stone-800">
                        <MapPin className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                        {r.title}
                      </p>
                      <p className="font-mono text-[11px] text-stone-500">
                        {r.report_code} • {timeAgo(r.created_at)}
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

        <div className="card flex flex-col p-5">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Severity Breakdown</h2>
          <p className="text-xs text-stone-500">Across your reported issues</p>
          {severityData.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-14 text-center text-xs text-stone-400">
              No severity data yet.
            </div>
          ) : (
            <div className="mt-3 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {severityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Neat Full-Width Map Preview */}
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Community Map</h2>
            <p className="text-xs text-stone-500">Publicly reported road hazards</p>
          </div>
          <Link to="/map" className="text-xs font-semibold text-[#1B5E4A] hover:underline dark:text-[#4A967A]">
            Open full map →
          </Link>
        </div>
        <Suspense
          fallback={<div className="flex h-64 items-center justify-center text-xs text-stone-400">Loading map...</div>}
        >
          <LazyPotholeMap reports={publicReports} height="280px" interactive={false} />
        </Suspense>
      </div>
    </div>
  );
}
