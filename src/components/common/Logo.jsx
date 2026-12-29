import { Link } from 'react-router-dom';
import { APP_NAME } from '../../config/constants';

export function Logo({ to = '/', size = 'md', showTagline = false, inverted = false }) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={`${iconSizes[size] || iconSizes.md} shrink-0`}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0B1628" />
        <path
          d="M32 8L52 17V31C52 43.2 43.4 53.6 32 56C20.6 53.6 12 43.2 12 31V17L32 8Z"
          fill="#132440"
          stroke="#2B82FF"
          strokeWidth="2.8"
        />
        <path
          d="M25 46L29.5 20H34.5L39 46"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="32" y1="25" x2="32" y2="29" stroke="#59A8FF" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="32" y1="34" x2="32" y2="39" stroke="#59A8FF" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="44" cy="22" r="4.5" fill="#22C55E" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-lg font-extrabold tracking-tight ${
            inverted ? 'text-white' : 'text-navy-900 dark:text-white'
          }`}
        >
          {APP_NAME.replace(' AI', '')}{' '}
          <span className="text-electric-500">AI</span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 text-[10px] font-medium tracking-wide ${
              inverted ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Safer Roads Together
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
