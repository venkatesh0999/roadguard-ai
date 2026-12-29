import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle2, ArrowRight, Radar } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReports } from '../../services/reportService';
import { StatusBadge, SeverityBadge } from '../../components/common/Badges';
import { TRACKING_STEPS } from '../../config/constants';
import { formatDate } from '../../utils/sanitize';
import { EmptyState } from '../../components/common/EmptyState';

export function ComplaintTrackingPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    getUserReports(user.id)
      .then(setReports)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = reports.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.report_code.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      (r.address || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Complaint Tracking
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Monitor live progress from initial submission through verification and repair completion.
        </p>
      </div>

      <div className="card p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Track by Report ID (e.g. RG-2026-...), title, or street name..."
            className="input-field pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-400">Loading your complaints...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="No complaints to track"
          description="Submit a road report to follow its live repair status step-by-step."
          action={<Link to="/report" className="btn-primary">Report Road Damage</Link>}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((r) => {
            const stepIdx = TRACKING_STEPS.indexOf(r.report_status);
            return (
              <div key={r.id} className="card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-electric-600 dark:text-electric-400">
                        {r.report_code}
                      </span>
                      <SeverityBadge severity={r.severity} />
                      <StatusBadge status={r.report_status} />
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                      {r.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Submitted {formatDate(r.created_at, true)}
                      {r.address ? ` • ${r.address}` : ''}
                    </p>
                  </div>
                  <Link to={`/reports/${r.id}`} className="btn-secondary py-2 text-xs">
                    Full Timeline <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {r.report_status === 'Rejected' ? (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
                    Rejected: {r.rejection_reason || r.admin_remarks || 'No reason provided.'}
                  </p>
                ) : (
                  <div className="flex items-center gap-1 overflow-x-auto pb-1">
                    {TRACKING_STEPS.map((st, i) => {
                      const active = stepIdx >= i;
                      return (
                        <div key={st} className="flex min-w-[92px] flex-1 flex-col items-center gap-1.5">
                          <div className="flex w-full items-center">
                            <div className={`h-1 flex-1 ${i === 0 ? 'bg-transparent' : active ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-navy-700'}`} />
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                active
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-200 text-slate-500 dark:bg-navy-800 dark:text-slate-400'
                              }`}
                            >
                              {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                            </span>
                            <div className={`h-1 flex-1 ${i === TRACKING_STEPS.length - 1 ? 'bg-transparent' : stepIdx > i ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-navy-700'}`} />
                          </div>
                          <span className={`text-[10px] font-semibold text-center ${active ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {r.admin_remarks && (
                  <p className="rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600 dark:bg-navy-950 dark:text-slate-300">
                    <strong>Admin Remark:</strong> {r.admin_remarks}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
