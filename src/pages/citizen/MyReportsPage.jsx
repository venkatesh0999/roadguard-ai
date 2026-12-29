import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, PlusCircle, FileText, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReports } from '../../services/reportService';
import { SeverityBadge, StatusBadge } from '../../components/common/Badges';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { REPORT_STATUSES, SEVERITY_LEVELS } from '../../config/constants';
import { formatDate } from '../../utils/sanitize';

export function MyReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    getUserReports(user.id)
      .then(setReports)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (status !== 'ALL' && r.report_status !== status) return false;
      if (severity !== 'ALL' && r.severity !== severity) return false;
      if (
        q &&
        !`${r.report_code} ${r.title} ${r.address} ${r.city} ${r.category}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reports, search, status, severity]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            My Reports
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            All road damage complaints submitted by your account.
          </p>
        </div>
        <Link to="/report" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          New Report
        </Link>
      </div>

      <div className="card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, title, street, or city..."
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field py-2 text-xs">
          <option value="ALL">All Statuses</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="input-field py-2 text-xs">
          <option value="ALL">All Severities</option>
          {SEVERITY_LEVELS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={reports.length === 0 ? 'You have not submitted any reports yet' : 'No matching reports'}
          description={
            reports.length === 0
              ? 'Help your community by reporting potholes or road hazards with photos and GPS coordinates.'
              : 'Try adjusting your search or filter selections.'
          }
          action={
            reports.length === 0 && (
              <Link to="/report" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                Submit First Report
              </Link>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500 dark:border-navy-800 dark:bg-navy-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Report</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-navy-800/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {r.image_url ? (
                          <img src={r.image_url} alt={r.title} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-navy-800">
                            <MapPin className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] font-bold text-electric-600 dark:text-electric-400">
                            {r.report_code}
                          </p>
                          <p className="max-w-[240px] truncate font-semibold text-slate-900 dark:text-white">
                            {r.title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">{r.category}</td>
                    <td className="px-5 py-3.5"><SeverityBadge severity={r.severity} /></td>
                    <td className="px-5 py-3.5"><StatusBadge status={r.report_status} /></td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">{formatDate(r.created_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/reports/${r.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400"
                      >
                        Details <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
