import { isSupabaseConfigured, supabase } from '../config/supabase';
import { ENV } from '../config/constants';
import { localStore, uid, hashPassword } from './localStore';
import { sanitizeText } from '../utils/sanitize';

function mapAuthError(error) {
  const msg = String(error?.message || error || 'Authentication failed.');
  if (msg.toLowerCase().includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (msg.toLowerCase().includes('email not confirmed')) {
    return 'Please verify your email address from your inbox before signing in.';
  }
  if (msg.toLowerCase().includes('already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (msg.toLowerCase().includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (msg.toLowerCase().includes('rate limit') || error?.status === 429) {
    return 'Too many verification emails were sent recently. Please try signing in if your account already exists, or wait a bit and try again.';
  }
  return msg;
}

export async function getCurrentSession() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(mapAuthError(error));
    return data.session;
  }
  const session = localStore.getSession();
  if (!session) return null;
  const user = localStore.getUsers().find((u) => u.id === session.userId);
  if (!user) {
    localStore.clearSession();
    return null;
  }
  return { user: { id: user.id, email: user.email } };
}

export async function fetchProfile(userId) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    return data;
  }
  const user = localStore.getUsers().find((u) => u.id === userId);
  if (!user) return null;
  const { password_hash, salt, ...safeProfile } = user;
  return safeProfile;
}

function getRedirectOrigin() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return ENV.appUrl || '';
}

export async function registerUser({ fullName, email, password, phone = '' }) {
  const cleanName = sanitizeText(fullName, 120);
  const cleanEmail = sanitizeText(email, 180).toLowerCase();
  const cleanPhone = sanitizeText(phone, 24);

  if (isSupabaseConfigured) {
    const origin = getRedirectOrigin();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          phone: cleanPhone,
        },
        emailRedirectTo: origin ? `${origin}/dashboard` : undefined,
      },
    });
    if (error) throw new Error(mapAuthError(error));
    return {
      user: data.user,
      session: data.session,
      needsEmailConfirmation: !data.session,
    };
  }

  // Local preview mode (salted SHA-256 hash, zero plaintext passwords)
  const users = localStore.getUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with this email already exists in local preview.');
  }
  const salt = uid();
  const password_hash = await hashPassword(password, salt);
  const now = new Date().toISOString();
  const newUser = {
    id: uid(),
    full_name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    avatar_url: '',
    city: '',
    role: 'citizen', // Always citizen by default
    notification_email: true,
    notification_status_updates: true,
    salt,
    password_hash,
    created_at: now,
    updated_at: now,
  };
  users.push(newUser);
  localStore.setUsers(users);
  localStore.setSession({ userId: newUser.id });

  const { password_hash: _ph, salt: _s, ...profile } = newUser;
  return {
    user: { id: profile.id, email: profile.email },
    session: { user: { id: profile.id, email: profile.email } },
    profile,
    needsEmailConfirmation: false,
  };
}

export async function loginUser({ email, password }) {
  const cleanEmail = sanitizeText(email, 180).toLowerCase();

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) throw new Error(mapAuthError(error));
    return { user: data.user, session: data.session };
  }

  const users = localStore.getUsers();
  const found = users.find((u) => u.email === cleanEmail);
  if (!found) {
    throw new Error('Incorrect email or password. Please check your credentials.');
  }
  const check = await hashPassword(password, found.salt);
  if (check !== found.password_hash) {
    throw new Error('Incorrect email or password. Please check your credentials.');
  }
  localStore.setSession({ userId: found.id });
  const { password_hash: _ph, salt: _s, ...profile } = found;
  return {
    user: { id: profile.id, email: profile.email },
    session: { user: { id: profile.id, email: profile.email } },
    profile,
  };
}

export async function logoutUser() {
  if (isSupabaseConfigured) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(mapAuthError(error));
    return;
  }
  localStore.clearSession();
}

export async function sendPasswordReset(email) {
  const cleanEmail = sanitizeText(email, 180).toLowerCase();
  if (isSupabaseConfigured) {
    const origin = getRedirectOrigin();
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: origin ? `${origin}/reset-password` : undefined,
    });
    if (error) throw new Error(mapAuthError(error));
    return { sent: true };
  }
  throw new Error(
    'Password reset emails require Supabase Auth to be configured (.env). Add your free Supabase URL and Anon key to enable real email recovery.'
  );
}

export async function updatePassword(newPassword) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(mapAuthError(error));
    return { updated: true };
  }
  const session = localStore.getSession();
  if (!session) throw new Error('You must be signed in to update your password.');
  const users = localStore.getUsers();
  const idx = users.findIndex((u) => u.id === session.userId);
  if (idx === -1) throw new Error('Account not found.');
  const salt = uid();
  users[idx].salt = salt;
  users[idx].password_hash = await hashPassword(newPassword, salt);
  users[idx].updated_at = new Date().toISOString();
  localStore.setUsers(users);
  return { updated: true };
}

export async function updateProfile(userId, updates) {
  // Never allow client-side role updates
  const safeUpdates = {
    ...(updates.full_name !== undefined ? { full_name: sanitizeText(updates.full_name, 120) } : {}),
    ...(updates.phone !== undefined ? { phone: sanitizeText(updates.phone, 24) } : {}),
    ...(updates.city !== undefined ? { city: sanitizeText(updates.city, 100) } : {}),
    ...(updates.notification_email !== undefined
      ? { notification_email: Boolean(updates.notification_email) }
      : {}),
    ...(updates.notification_status_updates !== undefined
      ? { notification_status_updates: Boolean(updates.notification_status_updates) }
      : {}),
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('profiles')
      .update(safeUpdates)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const users = localStore.getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Profile not found.');
  users[idx] = { ...users[idx], ...safeUpdates };
  localStore.setUsers(users);
  const { password_hash: _ph, salt: _s, ...profile } = users[idx];
  return profile;
}
