import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Download, CheckCircle2, XCircle, X, MapPin, Navigation, ExternalLink } from 'lucide-react';
import { getAllReportsAdmin, updateReportStatusAdmin } from '../../services/adminService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { REPORT_STATUSES, SEVERITY_LEVELS } from '../../config/constants';
import { SeverityBadge, StatusBadge } from '../../components/common/Badges';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { exportReportsToCsv } from '../../utils/exportCsv';
import {
  formatCoords,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsUrl,
  getOpenStreetMapUrl,
} from '../../utils/geo';
import { formatDate } from '../../utils/sanitize';

export function AdminReportsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('Under Review');
  const [remarks, setRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getAllReportsAdmin()
      .then(setReports)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const param = searchParams.get('status');
    if (param) setStatusFilter(param);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter === 'pending' && !['Submitted', 'Under Review'].includes(r.report_status)) {
        return false;
      }
      if (statusFilter !== 'ALL' && statusFilter !== 'pending' && r.report_status !== statusFilter) {
        return false;
      }
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
      if (
        q &&
        !`${r.report_code} ${r.title} ${r.address} ${r.city} ${r.profiles?.email || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reports, search, statusFilter, severityFilter]);

  const openModal = (report) => {
    setSelected(report);
    setNewStatus(report.report_status);
    setRemarks(report.admin_remarks || '');
    setRejectionReason(report.rejection_reason || '');
  };

  const handleSaveStatus = async (overrideStatus) => {
    const targetStatus = overrideStatus || newStatus;
    if (targetStatus === 'Rejected' && !rejectionReason.trim()) {
      toast.error('Please enter a reason when rejecting a report.');
      return;
    }
    setSaving(true);
    try {
      await updateReportStatusAdmin({
        reportId: selected.id,
        adminId: user.id,
        newStatus: targetStatus,
        remarks,
        rejectionReason,
      });
      toast.success(`Report ${selected.report_code} updated to "${targetStatus}".`);
      setSelected(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Report Management
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Inspect road damage photos, verify coordinates, update statuses, and notify citizens.
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => exportReportsToCsv(filtered)}
          className="btn-secondary text-xs"
        >
          <Download className="h-4 w-4" />
          Export Filtered CSV
        </button>
      </div>

      <div className="card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, location, or reporter email..."
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field py-2 text-xs">
          <option value="ALL">All Statuses</option>
          <option value="pending">Pending (Submitted / Review)</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="input-field py-2 text-xs">
          <option value="ALL">All Severities</option>
          {SEVERITY_LEVELS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-navy-800 dark:bg-navy-950/60">
                <tr>
                  <th className="px-5 py-3">Report</th>
                  <th className="px-5 py-3">Reporter</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                      No reports match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-navy-800/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {r.image_url ? (
                            <img src={r.image_url} alt={r.title} className="h-10 w-10 rounded-lg object-cover" />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-navy-800">
                              <MapPin className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <p className="font-mono text-[11px] font-bold text-electric-600">{r.report_code}</p>
                            <p className="max-w-[200px] truncate font-semibold text-slate-900 dark:text-white">{r.title}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                        {r.profiles?.full_name || 'Citizen'}
                        <br />
                        <span className="text-[11px] opacity-75">{r.profiles?.email || '—'}</span>
                      </td>
                      <td className="px-5 py-3.5"><SeverityBadge severity={r.severity} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={r.report_status} /></td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">{formatDate(r.created_at)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {getGoogleMapsDirectionsUrl(r.latitude, r.longitude) && (
                            <a
                              href={getGoogleMapsDirectionsUrl(r.latitude, r.longitude)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Navigate to report location in Google Maps"
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1B5E4A] hover:bg-[#EFF6F3] dark:border-stone-700 dark:bg-[#1F1C19] dark:text-[#4A967A]"
                            >
                              <Navigation className="h-3.5 w-3.5" />
                              Map
                            </a>
                          )}
                          <button type="button" onClick={() => openModal(r)} className="btn-secondary py-1.5 text-xs">
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-bold text-electric-600">{selected.report_code}</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selected.title}</h2>
                <p className="text-xs text-slate-500">
                  {selected.category} • {formatCoords(selected.latitude, selected.longitude)} • {selected.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selected.image_url && (
              <img
                src={selected.image_url}
                alt={selected.title}
                className="max-h-64 w-full rounded-xl bg-slate-950 object-contain"
              />
            )}

            {/* Direct Navigation Links for Admins & Field Crews */}
            {getGoogleMapsUrl(selected.latitude, selected.longitude) && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E4E0D8] bg-[#F6F5F1] p-3 dark:border-stone-700 dark:bg-[#161412]">
                <a
                  href={getGoogleMapsDirectionsUrl(selected.latitude, selected.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary py-2 text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Get Directions (Google Maps)
                </a>
                <a
                  href={getGoogleMapsUrl(selected.latitude, selected.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary py-2 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Pin
                </a>
                <a
                  href={getOpenStreetMapUrl(selected.latitude, selected.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary py-2 text-xs"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  OpenStreetMap
                </a>
              </div>
            )}

            {selected.description && (
              <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-navy-950 dark:text-slate-300">
                {selected.description}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Official Report Status</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input-field">
                  {REPORT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveStatus('Verified')}
                  className="btn-success flex-1 py-2.5 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Quick Verify
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveStatus('Rejected')}
                  className="btn-danger flex-1 py-2.5 text-xs"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </div>

            <div>
              <label className="label-text">Administrator Remarks</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Notes visible to the reporting citizen..."
                className="input-field"
              />
            </div>

            {newStatus === 'Rejected' && (
              <div>
                <label className="label-text">Rejection Reason *</label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Duplicate report, insufficient evidence, outside jurisdiction"
                  className="input-field"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-navy-800">
              <button type="button" onClick={() => setSelected(null)} className="btn-secondary">
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveStatus()}
                className="btn-primary"
              >
                {saving ? 'Saving...' : 'Save Status Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
