import { createClient } from '@supabase/supabase-js';
import { ENV } from './constants';

const isValidUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const isSupabaseConfigured =
  Boolean(ENV.supabaseUrl) &&
  Boolean(ENV.supabaseAnonKey) &&
  isValidUrl(ENV.supabaseUrl) &&
  !ENV.supabaseUrl.includes('your-project');

export const supabase = isSupabaseConfigured
  ? createClient(ENV.supabaseUrl, ENV.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
