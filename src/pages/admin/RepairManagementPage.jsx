import { useEffect, useState } from 'react';
import { Wrench, Plus, X, Upload, Navigation } from 'lucide-react';
import { getGoogleMapsDirectionsUrl } from '../../utils/geo';
import {
  getAllRepairRecordsAdmin,
  getAllReportsAdmin,
  upsertRepairRecord,
} from '../../services/adminService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { StatusBadge } from '../../components/common/Badges';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';

export function RepairManagementPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [repairs, setRepairs] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    reportId: '',
    assignedTeam: '',
    supervisorName: '',
    estimatedCompletion: '',
    repairStatus: 'Scheduled',
    repairNotes: '',
  });
  const [beforeFile, setBeforeFile] = useState(null);
  const [afterFile, setAfterFile] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([getAllRepairRecordsAdmin(), getAllReportsAdmin()])
      .then(([rp, rep]) => {
        setRepairs(rp);
        setReports(rep);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      reportId: reports[0]?.id || '',
      assignedTeam: '',
      supervisorName: '',
      estimatedCompletion: '',
      repairStatus: 'Scheduled',
      repairNotes: '',
    });
    setBeforeFile(null);
    setAfterFile(null);
    setModalOpen(true);
  };

  const openEdit = (rec) => {
    setEditing(rec);
    setForm({
      reportId: rec.report_id,
      assignedTeam: rec.assigned_team || '',
      supervisorName: rec.supervisor_name || '',
      estimatedCompletion: rec.estimated_completion || '',
      repairStatus: rec.repair_status || 'Scheduled',
      repairNotes: rec.repair_notes || '',
    });
    setBeforeFile(null);
    setAfterFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.reportId || !form.assignedTeam.trim()) {
      toast.error('Please select a report and assign a repair team.');
      return;
    }
    setSaving(true);
    try {
      await upsertRepairRecord({
        ...form,
        adminId: user.id,
        beforeImageFile: beforeFile,
        afterImageFile: afterFile,
        existingRecord: editing,
      });
      toast.success('Repair record saved and report status synced!');
      setModalOpen(false);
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
            Repair Management
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Assign maintenance teams, log field progress, and upload before/after verification photos.
          </p>
        </div>
        <button type="button" onClick={openCreate} disabled={reports.length === 0} className="btn-primary">
          <Plus className="h-4 w-4" />
          Assign Repair Job
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : repairs.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <Wrench className="mx-auto h-10 w-10 text-electric-500" />
          <h2 className="font-bold text-slate-900 dark:text-white">No repair jobs scheduled yet</h2>
          <p className="text-sm text-slate-500">Assign a team to a verified road report to start tracking restoration.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {repairs.map((rec) => (
            <div key={rec.id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-electric-600">
                    {rec.reports?.report_code || 'REPORT'}
                  </span>
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {rec.reports?.title || 'Road Repair Job'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Team: <strong>{rec.assigned_team}</strong>
                    {rec.supervisor_name ? ` • Supervisor: ${rec.supervisor_name}` : ''}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {rec.repair_status}
                </span>
              </div>

              {(rec.before_image_url || rec.after_image_url) && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase text-red-600">Before</p>
                    <img
                      src={rec.before_image_url || rec.reports?.image_url}
                      alt="Before"
                      className="h-32 w-full rounded-lg bg-slate-900 object-cover"
                    />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase text-emerald-600">After</p>
                    {rec.after_image_url ? (
                      <img src={rec.after_image_url} alt="After" className="h-32 w-full rounded-lg bg-slate-900 object-cover" />
                    ) : (
                      <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 text-[11px] text-slate-400 dark:border-navy-700">
                        Pending photo
                      </div>
                    )}
                  </div>
                </div>
              )}

              {rec.repair_notes && <p className="text-xs text-slate-600 dark:text-slate-400">{rec.repair_notes}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-navy-800">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Report:</span>
                  <StatusBadge status={rec.reports?.report_status} />
                </div>
                <div className="flex items-center gap-3">
                  {getGoogleMapsDirectionsUrl(rec.reports?.latitude, rec.reports?.longitude) && (
                    <a
                      href={getGoogleMapsDirectionsUrl(rec.reports.latitude, rec.reports.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1B5E4A] hover:underline dark:text-[#4A967A]"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Directions
                    </a>
                  )}
                  <button type="button" onClick={() => openEdit(rec)} className="font-semibold text-electric-600 hover:underline">
                    Edit / Upload Photos
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleSave} className="card max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Update Repair Job' : 'Assign Repair Team'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="label-text">Linked Report *</label>
              <select
                value={form.reportId}
                disabled={Boolean(editing)}
                onChange={(e) => setForm({ ...form, reportId: e.target.value })}
                className="input-field"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.report_code} — {r.title} ({r.report_status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Repair Team *</label>
                <input
                  type="text"
                  required
                  value={form.assignedTeam}
                  onChange={(e) => setForm({ ...form, assignedTeam: e.target.value })}
                  placeholder="e.g. Ward 4 Asphalt Crew"
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Supervisor Name</label>
                <input
                  type="text"
                  value={form.supervisorName}
                  onChange={(e) => setForm({ ...form, supervisorName: e.target.value })}
                  placeholder="Optional"
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Repair Status</label>
                <select
                  value={form.repairStatus}
                  onChange={(e) => setForm({ ...form, repairStatus: e.target.value })}
                  className="input-field"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="In Progress">In Progress (marks report active)</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed (marks report Resolved)</option>
                </select>
              </div>
              <div>
                <label className="label-text">Estimated Completion</label>
                <input
                  type="date"
                  value={form.estimatedCompletion}
                  onChange={(e) => setForm({ ...form, estimatedCompletion: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="label-text">Repair Notes</label>
              <textarea
                rows={3}
                value={form.repairNotes}
                onChange={(e) => setForm({ ...form, repairNotes: e.target.value })}
                placeholder="Materials used, patch dimensions, inspection notes..."
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs hover:border-electric-400 dark:border-navy-700">
                <Upload className="h-4 w-4 text-red-500" />
                <span className="font-semibold">Before Photo</span>
                <span className="text-[11px] text-slate-400 truncate max-w-full">
                  {beforeFile?.name || 'Optional JPG/PNG/WEBP'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setBeforeFile(e.target.files?.[0] || null)}
                />
              </label>
              <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs hover:border-emerald-400 dark:border-navy-700">
                <Upload className="h-4 w-4 text-emerald-500" />
                <span className="font-semibold">After Repair Photo</span>
                <span className="text-[11px] text-slate-400 truncate max-w-full">
                  {afterFile?.name || 'Optional JPG/PNG/WEBP'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setAfterFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Repair Record'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
