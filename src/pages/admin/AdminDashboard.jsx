import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Wrench,
  AlertOctagon,
  ArrowRight,
  Download,
  Navigation,
} from 'lucide-react';
import { getAllReportsAdmin } from '../../services/adminService';
import { exportReportsToCsv } from '../../utils/exportCsv';
import { getGoogleMapsDirectionsUrl } from '../../utils/geo';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import { SeverityBadge, StatusBadge } from '../../components/common/Badges';
import { useToast } from '../../contexts/ToastContext';
import { formatDate } from '../../utils/sanitize';

export function AdminDashboard() {
  const { toast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getAllReportsAdmin()
      .then(setReports)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(
    () => ({
      total: reports.length,
      pending: reports.filter((r) => ['Submitted', 'Under Review'].includes(r.report_status)).length,
      verified: reports.filter((r) => ['Verified', 'Repair in Progress'].includes(r.report_status)).length,
      repaired: reports.filter((r) => r.report_status === 'Resolved').length,
      critical: reports.filter((r) => r.severity === 'Critical' && r.report_status !== 'Resolved').length,
    }),
    [reports]
  );

  const urgent = reports
    .filter((r) => r.report_status !== 'Resolved' && r.report_status !== 'Rejected')
    .sort((a, b) => {
      const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      return (rank[a.severity] ?? 4) - (rank[b.severity] ?? 4);
    })
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Admin Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Verify citizen reports, prioritize critical road hazards, and track repair operations.
          </p>
        </div>
        <button
          type="button"
          disabled={reports.length === 0}
          onClick={() => {
            exportReportsToCsv(reports);
            toast.success('Exported reports CSV.');
          }}
          className="btn-secondary text-xs"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {loading ? (
        <CardSkeleton count={5} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Total Complaints', value: stats.total, icon: ClipboardList, tone: 'bg-electric-50 text-electric-600 dark:bg-electric-500/15 dark:text-electric-400' },
            { label: 'Pending Review', value: stats.pending, icon: Clock, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
            { label: 'Verified Active', value: stats.verified, icon: CheckCircle2, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
            { label: 'Repaired Potholes', value: stats.repaired, icon: Wrench, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
            { label: 'Critical Hazards', value: stats.critical, icon: AlertOctagon, tone: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400' },
          ].map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {value}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Priority Queue */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-navy-800">
          <h2 className="font-bold text-slate-900 dark:text-white">Priority Action Queue</h2>
          <Link to="/admin/reports" className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">
            Manage All Reports <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {urgent.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No active complaints awaiting review.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-navy-800 dark:bg-navy-950/60">
                <tr>
                  <th className="px-5 py-3">Report</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3 text-right">Route</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                {urgent.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-navy-800/40">
                    <td className="px-5 py-3">
                      <Link to="/admin/reports" className="font-mono text-xs font-bold text-electric-600 hover:underline">
                        {r.report_code}
                      </Link>
                      <p className="font-semibold text-slate-900 dark:text-white">{r.title}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {r.city || r.address || `${Number(r.latitude).toFixed(3)}, ${Number(r.longitude).toFixed(3)}`}
                    </td>
                    <td className="px-5 py-3"><SeverityBadge severity={r.severity} /></td>
                    <td className="px-5 py-3"><StatusBadge status={r.report_status} /></td>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDate(r.created_at)}</td>
                    <td className="px-5 py-3 text-right">
                      {getGoogleMapsDirectionsUrl(r.latitude, r.longitude) && (
                        <a
                          href={getGoogleMapsDirectionsUrl(r.latitude, r.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-[#1B5E4A] hover:bg-[#EFF6F3] dark:border-stone-700 dark:text-[#4A967A]"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Directions
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Admin Links */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { to: '/admin/reports', title: 'Review & Verify Reports', desc: 'Approve verified road hazards, update status, or reject duplicates with reasons.' },
          { to: '/admin/repairs', title: 'Manage Repairs', desc: 'Assign field repair teams, record completion dates, and upload after-repair photos.' },
          { to: '/admin/analytics', title: 'Analytics & Exports', desc: 'Inspect monthly trends, severity distributions, resolution times, and CSV reports.' },
        ].map((card) => (
          <Link key={card.to} to={card.to} className="card p-5 transition hover:-translate-y-0.5 hover:border-electric-300 dark:hover:border-electric-500/40">
            <h3 className="font-bold text-slate-900 dark:text-white">{card.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{card.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
