import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  CheckCircle2,
  XCircle,
  Wrench,
  Star,
  MessageSquare,
  Navigation,
  ExternalLink,
} from 'lucide-react';
import { getReportById, submitRepairFeedback } from '../../services/reportService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import { SeverityBadge, StatusBadge } from '../../components/common/Badges';
import { TRACKING_STEPS } from '../../config/constants';
import {
  formatCoords,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsUrl,
} from '../../utils/geo';
import { formatDate } from '../../utils/sanitize';

const LazyLocationPickerMap = lazy(() =>
  import('../../components/map/LocationPickerMap').then((m) => ({ default: m.LocationPickerMap }))
);

export function ReportDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Repair feedback state
  const [rating, setRating] = useState(5);
  const [isFixed, setIsFixed] = useState(true);
  const [comment, setComment] = useState('');
  const [savingFb, setSavingFb] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    getReportById(id)
      .then(setData)
      .catch((err) => setError(err.message || 'Unable to load report details.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loading) return <PageLoader label="Loading report details..." />;

  if (error || !data?.report) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <div className="card p-8">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Report Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {error || 'This report does not exist or you do not have permission to view it.'}
          </p>
          <Link to="/my-reports" className="btn-primary mt-6">Back to My Reports</Link>
        </div>
      </div>
    );
  }

  const { report, updates, repairs, feedback } = data;
  const activeStepIdx = TRACKING_STEPS.indexOf(report.report_status);
  const latestRepair = repairs[0] || null;
  const userFeedback = feedback.find((f) => f.user_id === user?.id);
  const canGiveFeedback =
    report.report_status === 'Resolved' && report.user_id === user?.id && !userFeedback;

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSavingFb(true);
    try {
      await submitRepairFeedback({
        reportId: report.id,
        userId: user.id,
        rating,
        isFixed,
        comment,
      });
      toast.success('Thank you for verifying this repair!');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingFb(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/my-reports"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-electric-600 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Reports
        </Link>
        <div className="flex items-center gap-2">
          <SeverityBadge severity={report.severity} />
          <StatusBadge status={report.report_status} />
        </div>
      </div>

      {/* Header Card */}
      <div className="card p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg bg-electric-50 px-2.5 py-1 font-mono font-bold text-electric-700 dark:bg-electric-500/15 dark:text-electric-300">
            {report.report_code}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-navy-800 dark:text-slate-300">
            {report.category}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-navy-800 dark:text-slate-300">
            Detection: {report.detection_status}
          </span>
        </div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          {report.title}
        </h1>
        {report.description && (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {report.description}
          </p>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            Submitted {formatDate(report.created_at, true)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            {formatCoords(report.latitude, report.longitude)}
          </span>
        </div>
      </div>

      {/* Progress Timeline */}
      <div className="card p-6">
        <h2 className="mb-5 text-base font-bold text-slate-900 dark:text-white">
          Complaint Progress Timeline
        </h2>
        {report.report_status === 'Rejected' ? (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">Report Rejected</p>
              <p className="mt-1 text-xs">
                {report.rejection_reason || report.admin_remarks || 'No rejection reason recorded.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            {TRACKING_STEPS.map((step, idx) => {
              const done = activeStepIdx >= idx;
              return (
                <div key={step} className="flex items-center gap-2 sm:flex-col sm:text-center">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      done
                        ? 'bg-emerald-600 text-white'
                        : 'border-2 border-slate-200 bg-slate-50 text-slate-400 dark:border-navy-700 dark:bg-navy-950'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-5 w-5" /> : idx + 1}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      done ? 'text-slate-900 dark:text-white' : 'text-slate-400'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Photo & Location Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5 space-y-3">
          <h2 className="font-bold text-slate-900 dark:text-white">Evidence Photograph</h2>
          {report.image_url ? (
            <img
              src={report.image_url}
              alt={report.title}
              className="max-h-80 w-full rounded-xl object-contain bg-slate-950"
            />
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 py-14 text-center text-xs text-slate-400 dark:border-navy-700">
              No photo attached to this report.
            </p>
          )}
        </div>

        <div className="card p-5 space-y-3">
          <h2 className="font-bold text-slate-900 dark:text-white">GPS Location</h2>
          <Suspense
            fallback={<div className="flex h-60 items-center justify-center text-xs text-slate-400">Loading map...</div>}
          >
            <LazyLocationPickerMap
              latitude={report.latitude}
              longitude={report.longitude}
              height="240px"
            />
          </Suspense>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {report.address || 'No street address entered'}
            {report.landmark ? ` • Landmark: ${report.landmark}` : ''}
          </p>
          {getGoogleMapsDirectionsUrl(report.latitude, report.longitude) && (
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={getGoogleMapsDirectionsUrl(report.latitude, report.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary py-1.5 text-xs"
              >
                <Navigation className="h-3.5 w-3.5" />
                Get Directions
              </a>
              <a
                href={getGoogleMapsUrl(report.latitude, report.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary py-1.5 text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Google Maps
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Admin Remarks & Repair Verification */}
      {(report.admin_remarks || latestRepair) && (
        <div className="card p-6 space-y-5">
          {report.admin_remarks && (
            <div className="flex items-start gap-3 rounded-xl bg-electric-50/70 p-4 dark:bg-electric-500/10">
              <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-electric-600 dark:text-electric-400" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-electric-700 dark:text-electric-300">
                  Administrator Remarks
                </p>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{report.admin_remarks}</p>
              </div>
            </div>
          )}

          {latestRepair && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <Wrench className="h-5 w-5 text-emerald-600" />
                  Repair Details
                </h2>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {latestRepair.repair_status}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-navy-950">
                  <p className="text-slate-500">Assigned Team</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">{latestRepair.assigned_team || '—'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-navy-950">
                  <p className="text-slate-500">Supervisor</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">{latestRepair.supervisor_name || '—'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-navy-950">
                  <p className="text-slate-500">Target Completion</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {latestRepair.estimated_completion || '—'}
                  </p>
                </div>
              </div>
              {latestRepair.repair_notes && (
                <p className="text-sm text-slate-600 dark:text-slate-300">{latestRepair.repair_notes}</p>
              )}
              {(latestRepair.before_image_url || latestRepair.after_image_url) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-xs font-bold uppercase text-red-600">Before Repair</p>
                    <img
                      src={latestRepair.before_image_url || report.image_url}
                      alt="Before road repair"
                      className="h-56 w-full rounded-xl object-cover bg-slate-900"
                    />
                  </div>
                  {latestRepair.after_image_url && (
                    <div>
                      <p className="mb-1.5 text-xs font-bold uppercase text-emerald-600">After Repair</p>
                      <img
                        src={latestRepair.after_image_url}
                        alt="After road repair"
                        className="h-56 w-full rounded-xl object-cover bg-slate-900"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Status History */}
      <div className="card p-6">
        <h2 className="mb-4 font-bold text-slate-900 dark:text-white">Status Update History</h2>
        {updates.length === 0 ? (
          <p className="text-xs text-slate-500">No update history logged yet.</p>
        ) : (
          <ol className="space-y-4 border-l-2 border-slate-200 pl-5 dark:border-navy-700">
            {updates.map((u) => (
              <li key={u.id} className="relative">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-electric-600 dark:border-navy-900" />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={u.new_status} />
                  <span className="text-xs text-slate-400">{formatDate(u.created_at, true)}</span>
                </div>
                {u.remarks && (
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{u.remarks}</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Citizen Repair Verification Feedback */}
      {canGiveFeedback && (
        <form onSubmit={handleFeedbackSubmit} className="card space-y-4 p-6">
          <h2 className="font-bold text-slate-900 dark:text-white">Verify Completed Repair</h2>
          <p className="text-xs text-slate-500">Was this road hazard actually repaired properly? Share your rating.</p>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`h-6 w-6 ${
                    star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-navy-600'
                  }`}
                />
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isFixed}
              onChange={(e) => setIsFixed(e.target.checked)}
              className="rounded accent-electric-600"
            />
            Yes, the road damage is satisfactorily fixed.
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional comment about the repair quality..."
            className="input-field"
          />
          <button type="submit" disabled={savingFb} className="btn-success">
            {savingFb ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      )}

      {userFeedback && (
        <div className="card flex items-center gap-3 p-5 text-sm">
          <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
          <p className="text-slate-700 dark:text-slate-300">
            You rated this repair <strong>{userFeedback.rating}/5</strong> (
            {userFeedback.is_fixed ? 'Confirmed fixed' : 'Issue persists'}).
            {userFeedback.comment ? ` "${userFeedback.comment}"` : ''}
          </p>
        </div>
      )}
    </div>
  );
}
