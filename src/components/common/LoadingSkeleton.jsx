export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5 animate-pulse">
          <div className="h-4 w-24 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-3 h-8 w-16 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-2 h-3 w-32 rounded bg-slate-100 dark:bg-navy-800/70" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="card overflow-hidden animate-pulse">
      <div className="border-b border-slate-100 px-6 py-4 dark:border-navy-800">
        <div className="h-5 w-40 rounded bg-slate-200 dark:bg-navy-800" />
      </div>
      <div className="divide-y divide-slate-100 dark:divide-navy-800">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-6 py-4">
            <div className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-navy-800" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 rounded bg-slate-200 dark:bg-navy-800" />
              <div className="h-3 w-72 rounded bg-slate-100 dark:bg-navy-800/70" />
            </div>
            <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-navy-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-8">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-electric-200 border-t-electric-600 dark:border-navy-800 dark:border-t-electric-500" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
