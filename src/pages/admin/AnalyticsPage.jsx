import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import { getAllReportsAdmin } from '../../services/adminService';
import { exportReportsToCsv } from '../../utils/exportCsv';
import { REPORT_STATUSES, SEVERITY_LEVELS, SEVERITY_META } from '../../config/constants';
import { SAMPLE_ANALYTICS_PREVIEW } from '../../utils/sampleData';
import { useToast } from '../../contexts/ToastContext';

export function AnalyticsPage() {
  const { toast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');

  useEffect(() => {
    setLoading(true);
    getAllReportsAdmin()
      .then(setReports)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const loc = locationFilter.trim().toLowerCase();
    return reports.filter((r) => {
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
      if (loc && !`${r.city || ''} ${r.address || ''}`.toLowerCase().includes(loc)) return false;
      if (dateFrom && new Date(r.created_at) < new Date(dateFrom)) return false;
      return true;
    });
  }, [reports, severityFilter, locationFilter, dateFrom]);

  const usingSample = !loading && reports.length === 0;

  const monthlyData = useMemo(() => {
    if (usingSample) return SAMPLE_ANALYTICS_PREVIEW;
    const map = {};
    filtered.forEach((r) => {
      const d = new Date(r.created_at);
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (!map[key]) map[key] = { month: key, reports: 0, resolved: 0 };
      map[key].reports += 1;
      if (r.report_status === 'Resolved') map[key].resolved += 1;
    });
    return Object.values(map);
  }, [filtered, usingSample]);

  const severityData = useMemo(
    () =>
      SEVERITY_LEVELS.map((sev) => ({
        name: sev,
        count: filtered.filter((r) => r.severity === sev).length,
        color: SEVERITY_META[sev].color,
      })),
    [filtered]
  );

  const statusData = useMemo(
    () =>
      REPORT_STATUSES.map((st) => ({
        name: st,
        count: filtered.filter((r) => r.report_status === st).length,
      })).filter((d) => d.count > 0),
    [filtered]
  );

  const repairedVsUnrepaired = useMemo(
    () => [
      { name: 'Repaired', value: filtered.filter((r) => r.report_status === 'Resolved').length, color: '#10b981' },
      { name: 'Unrepaired', value: filtered.filter((r) => !['Resolved', 'Rejected'].includes(r.report_status)).length, color: '#f97316' },
    ],
    [filtered]
  );

  const locationData = useMemo(() => {
    const counts = {};
    filtered.forEach((r) => {
      const city = r.city || 'Unspecified';
      counts[city] = (counts[city] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filtered]);

  const avgResolutionDays = useMemo(() => {
    const resolved = filtered.filter((r) => r.report_status === 'Resolved' && r.resolved_at);
    if (!resolved.length) return null;
    const totalDays = resolved.reduce((acc, r) => {
      const diffMs = new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime();
      return acc + Math.max(0, diffMs / (1000 * 60 * 60 * 24));
    }, 0);
    return (totalDays / resolved.length).toFixed(1);
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Analytics Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Road damage trends, repair throughput, and geographic density insights.
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => exportReportsToCsv(filtered, 'roadguard-analytics.csv')}
          className="btn-secondary text-xs"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {usingSample && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <strong>Sample Preview Data:</strong> No database reports exist yet, so the monthly trend
          chart displays clearly labelled sample data. Once real reports are submitted, all charts
          automatically render live records.
        </div>
      )}

      {/* Filters */}
      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="input-field py-2 text-xs">
          <option value="ALL">All Severities</option>
          {SEVERITY_LEVELS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          placeholder="Filter by city / address..."
          className="input-field py-2 text-xs"
        />
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="input-field py-2 text-xs"
        />
        <div className="flex items-center justify-center rounded-xl bg-electric-50 px-3 py-2 text-xs font-semibold text-electric-700 dark:bg-electric-500/15 dark:text-electric-300">
          Avg Resolution: {avgResolutionDays !== null ? `${avgResolutionDays} days` : 'N/A'}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-1 font-bold text-slate-900 dark:text-white">
            Monthly Pothole Reports {usingSample && <span className="text-xs font-normal text-amber-600">(Sample)</span>}
          </h2>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="reports" name="Reported" stroke="#b45309" strokeWidth={2.5} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#1b5e4a" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-1 font-bold text-slate-900 dark:text-white">Reports by Severity</h2>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-1 font-bold text-slate-900 dark:text-white">Repaired vs Unrepaired Roads</h2>
          <div className="mt-3 h-64 w-full">
            {repairedVsUnrepaired.every((d) => d.value === 0) ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No active or resolved records yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={repairedVsUnrepaired} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                    {repairedVsUnrepaired.map((e) => (
                      <Cell key={e.name} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-1 font-bold text-slate-900 dark:text-white">Reports by Status</h2>
          <div className="mt-3 h-64 w-full">
            {statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No status data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis type="number" fontSize={12} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" width={115} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1b5e4a" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {locationData.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-1 font-bold text-slate-900 dark:text-white">Top Reported Locations</h2>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locationData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="city" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#c2410c" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
