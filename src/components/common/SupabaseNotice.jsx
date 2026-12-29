import { Database, X } from 'lucide-react';
import { useState } from 'react';
import { isSupabaseConfigured } from '../../config/supabase';

export function SupabaseNotice({ compact = false }) {
  const [dismissed, setDismissed] = useState(false);
  if (isSupabaseConfigured || dismissed) return null;

  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="leading-snug">
          <span className="font-semibold">Local Preview Mode:</span> Supabase credentials are not set
          in <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-500/20">.env</code>{' '}
          yet. Data is saved only in your browser&apos;s localStorage. Follow{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-500/20">README.md</code>{' '}
          to connect your free Supabase project (₹0, no card required).
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss notice"
        className="rounded p-0.5 opacity-60 hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
