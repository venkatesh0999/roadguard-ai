import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const STYLES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-navy-900 dark:text-emerald-300',
  error: 'border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-navy-900 dark:text-red-300',
  warning: 'border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-500/30 dark:bg-navy-900 dark:text-orange-300',
  info: 'border-blue-200 bg-blue-50 text-blue-900 dark:border-electric-500/30 dark:bg-navy-900 dark:text-electric-300',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[9999] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      role="region"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((t) => {
        const Icon = ICONS[t.type] || Info;
        return (
          <div
            key={t.id}
            className={`animate-slide-up flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${STYLES[t.type] || STYLES.info}`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-0.5 opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
