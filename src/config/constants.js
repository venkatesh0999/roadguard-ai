export const APP_NAME = 'RoadGuard AI';
export const APP_TAGLINE = 'Making Every Road Safer with AI';

export const DAMAGE_CATEGORIES = [
  'Pothole',
  'Cracked road',
  'Waterlogging',
  'Road collapse',
  'Damaged speed breaker',
  'Other',
];

export const SEVERITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const REPORT_STATUSES = [
  'Submitted',
  'Under Review',
  'Verified',
  'Repair in Progress',
  'Resolved',
  'Rejected',
];

export const TRACKING_STEPS = [
  'Submitted',
  'Under Review',
  'Verified',
  'Repair in Progress',
  'Resolved',
];

export const SEVERITY_META = {
  Low: {
    color: '#3b82f6',
    bg: 'bg-blue-50 dark:bg-blue-500/10',
    text: 'text-blue-700 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-500/30',
    dot: 'bg-blue-500',
  },
  Medium: {
    color: '#f97316',
    bg: 'bg-orange-50 dark:bg-orange-500/10',
    text: 'text-orange-700 dark:text-orange-300',
    border: 'border-orange-200 dark:border-orange-500/30',
    dot: 'bg-orange-500',
  },
  High: {
    color: '#ea580c',
    bg: 'bg-amber-50 dark:bg-amber-500/10',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-600',
  },
  Critical: {
    color: '#ef4444',
    bg: 'bg-red-50 dark:bg-red-500/10',
    text: 'text-red-700 dark:text-red-300',
    border: 'border-red-200 dark:border-red-500/30',
    dot: 'bg-red-500',
  },
};

export const STATUS_META = {
  Submitted: {
    bg: 'bg-slate-100 dark:bg-slate-700/40',
    text: 'text-slate-700 dark:text-slate-200',
    border: 'border-slate-200 dark:border-slate-600',
  },
  'Under Review': {
    bg: 'bg-blue-50 dark:bg-blue-500/15',
    text: 'text-blue-700 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-500/30',
  },
  Verified: {
    bg: 'bg-indigo-50 dark:bg-indigo-500/15',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-500/30',
  },
  'Repair in Progress': {
    bg: 'bg-orange-50 dark:bg-orange-500/15',
    text: 'text-orange-700 dark:text-orange-300',
    border: 'border-orange-200 dark:border-orange-500/30',
  },
  Resolved: {
    bg: 'bg-emerald-50 dark:bg-emerald-500/15',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-500/30',
  },
  Rejected: {
    bg: 'bg-red-50 dark:bg-red-500/15',
    text: 'text-red-700 dark:text-red-300',
    border: 'border-red-200 dark:border-red-500/30',
  },
};

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const DEFAULT_MAP_CENTER = [20.5937, 78.9629]; // India center (neutral overview until user locates or filters)
export const DEFAULT_MAP_ZOOM = 5;

export const ENV = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  tfjsModelUrl: import.meta.env.VITE_TFJS_MODEL_URL || '',
  tfjsModelLabels: (import.meta.env.VITE_TFJS_MODEL_LABELS || 'pothole,crack,waterlogging,road_damage')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  tfjsModelType: import.meta.env.VITE_TFJS_MODEL_TYPE || 'graph',
  appUrl: import.meta.env.VITE_APP_URL || (typeof window !== 'undefined' ? window.location.origin : ''),
};

export const FREE_TIER_LIMITS = [
  { service: 'Supabase Database', limit: '500 MB PostgreSQL storage (free tier, no card required)' },
  { service: 'Supabase Storage', limit: '1 GB file storage (images compressed client-side to save space)' },
  { service: 'Supabase Auth', limit: '50,000 monthly active users' },
  { service: 'OpenStreetMap & Nominatim', limit: 'Free community tiles & geocoding (~1 req/sec fair use)' },
  { service: 'Vercel Hobby Hosting', limit: '100 GB bandwidth/month, automatic HTTPS, no card required' },
  { service: 'Browser TensorFlow.js', limit: '100% free client-side inference on CPU/WebGL, zero API cost' },
];
