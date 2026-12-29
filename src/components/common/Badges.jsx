import { STATUS_META, SEVERITY_META } from '../../config/constants';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.Submitted;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border}`}
    >
      {status || 'Submitted'}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || SEVERITY_META.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {severity || 'Medium'}
    </span>
  );
}
