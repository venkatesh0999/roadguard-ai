import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md', showTagline = false, inverted = false }) {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-8 w-8',
    lg: 'h-9 w-9',
  };

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={`${iconSizes[size] || iconSizes.md} shrink-0`}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="6"
          fill={inverted ? '#FFFFFF' : '#111827'}
          className={inverted ? '' : 'dark:fill-white'}
        />
        <path
          d="M9 24L13.5 8H18.5L23 24"
          stroke={inverted ? '#111827' : '#FFFFFF'}
          className={inverted ? '' : 'dark:stroke-zinc-950'}
          strokeWidth="2.2"
          strokeLinecap="square"
        />
        <line x1="16" y1="11.5" x2="16" y2="15" stroke="#D97706" strokeWidth="2.2" />
        <line x1="16" y1="18.5" x2="16" y2="22" stroke="#D97706" strokeWidth="2.2" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`text-[15px] font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-zinc-900 dark:text-white'
          }`}
        >
          RoadGuard
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 font-mono text-[10px] uppercase tracking-wider ${
              inverted ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            Road Safety Ops
          </span>
        )}
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
