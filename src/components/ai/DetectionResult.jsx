import { Check, X, Trash2, ArrowRight, Cpu, Info } from 'lucide-react';

export function DetectionResult({
  result,
  detections = [],
  onConfirm,
  onReject,
  onDelete,
  onProceedToReport,
}) {
  const confirmedCount = detections.filter((d) => d.status === 'confirmed').length;
  const aiCount = detections.filter((d) => d.source === 'ai').length;
  const manualCount = detections.filter((d) => d.source === 'manual').length;

  return (
    <div className="card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-electric-600 dark:text-electric-400" />
          <h3 className="font-bold text-slate-900 dark:text-white">Detection Results</h3>
        </div>
        {result?.modelLoaded && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            Real TF.js • {result.backend?.toUpperCase()} • {result.inferenceTimeMs} ms
          </span>
        )}
      </div>

      {result?.message && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${
            result.modelLoaded
              ? 'border-blue-200 bg-blue-50 text-blue-900 dark:border-electric-500/30 dark:bg-electric-500/10 dark:text-electric-200'
              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
          }`}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{result.message}</p>
        </div>
      )}

      {/* Classification scores (if LayersModel) */}
      {result?.classification && result.classification.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Model Classification Output
          </p>
          {result.classification.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span className="capitalize text-slate-700 dark:text-slate-200">{item.label}</span>
                <span className="text-slate-500">{(item.score * 100).toFixed(1)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                <div
                  className="h-full rounded-full bg-electric-500 transition-all"
                  style={{ width: `${Math.max(2, item.score * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bounding box list */}
      {detections.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-navy-700 dark:text-slate-400">
          No regions marked yet. Load a trained TF.js model to run inference or draw boxes manually on the image.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {detections.map((det, idx) => (
            <div
              key={det.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
                det.status === 'confirmed'
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                  : det.status === 'rejected'
                  ? 'border-red-200 bg-red-50/40 opacity-75 dark:border-red-500/30 dark:bg-red-500/5'
                  : 'border-slate-200 bg-slate-50/70 dark:border-navy-700 dark:bg-navy-950/60'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white capitalize">
                  #{idx + 1} {det.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {det.source === 'ai'
                    ? `AI confidence: ${(det.score * 100).toFixed(1)}%`
                    : 'Manual annotation (user-drawn)'}{' '}
                  • Status: <span className="font-semibold capitalize">{det.status}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onConfirm?.(det.id)}
                  title="Confirm detection"
                  className={`rounded-lg p-1.5 transition-colors ${
                    det.status === 'confirmed'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-white text-emerald-600 hover:bg-emerald-50 dark:border-navy-700 dark:bg-navy-900'
                  }`}
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onReject?.(det.id)}
                  title="Reject detection"
                  className={`rounded-lg p-1.5 transition-colors ${
                    det.status === 'rejected'
                      ? 'bg-red-600 text-white'
                      : 'border border-slate-200 bg-white text-red-600 hover:bg-red-50 dark:border-navy-700 dark:bg-navy-900'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(det.id)}
                  title="Remove box"
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-600 dark:border-navy-700 dark:bg-navy-900"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
        <span>
          Confirmed: <strong className="text-slate-900 dark:text-white">{confirmedCount}</strong> • AI:{' '}
          {aiCount} • Manual: {manualCount}
        </span>
        <button type="button" onClick={onProceedToReport} className="btn-primary py-2 text-xs">
          Use in Report Form
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
