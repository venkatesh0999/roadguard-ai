/**
 * Local browser storage fallback ONLY used when Supabase credentials are missing.
 * Clearly surfaced in the UI as "Local Preview Mode".
 * Even in local preview mode, passwords are salted + hashed with Web Crypto SHA-256
 * (never stored in plaintext) and zero fake real-world reports are invented silently.
 */

const KEYS = {
  users: 'rg_local_users_v1',
  session: 'rg_local_session_v1',
  reports: 'rg_local_reports_v1',
  updates: 'rg_local_updates_v1',
  repairs: 'rg_local_repairs_v1',
  notifications: 'rg_local_notifications_v1',
  feedback: 'rg_local_feedback_v1',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function generateReportCode() {
  const yr = new Date().getFullYear();
  const rnd = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `RG-${yr}-${rnd}`;
}

export async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const localStore = {
  getUsers: () => read(KEYS.users, []),
  setUsers: (u) => write(KEYS.users, u),
  getSession: () => read(KEYS.session, null),
  setSession: (s) => write(KEYS.session, s),
  clearSession: () => localStorage.removeItem(KEYS.session),

  getReports: () => read(KEYS.reports, []),
  setReports: (r) => write(KEYS.reports, r),

  getUpdates: () => read(KEYS.updates, []),
  setUpdates: (u) => write(KEYS.updates, u),

  getRepairs: () => read(KEYS.repairs, []),
  setRepairs: (r) => write(KEYS.repairs, r),

  getNotifications: () => read(KEYS.notifications, []),
  setNotifications: (n) => write(KEYS.notifications, n),

  getFeedback: () => read(KEYS.feedback, []),
  setFeedback: (f) => write(KEYS.feedback, f),

  resetAll() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  },
};
