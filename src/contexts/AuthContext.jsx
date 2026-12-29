import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../config/supabase';
import {
  fetchProfile,
  getCurrentSession,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = useCallback(async (authUser) => {
    if (!authUser) {
      setProfile(null);
      return null;
    }
    try {
      const p = await fetchProfile(authUser.id);
      setProfile(p);
      return p;
    } catch {
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const session = await getCurrentSession();
        if (!active) return;
        const authUser = session?.user || null;
        setUser(authUser);
        if (authUser) await loadUserProfile(authUser);
      } catch {
        if (active) {
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    init();

    let subscription = null;
    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        const authUser = session?.user || null;
        setUser(authUser);
        if (authUser) {
          await loadUserProfile(authUser);
        } else {
          setProfile(null);
        }
        setLoading(false);
      });
      subscription = data.subscription;
    }

    return () => {
      active = false;
      subscription?.unsubscribe?.();
    };
  }, [loadUserProfile]);

  const register = async (fields) => {
    const result = await registerUser(fields);
    if (result.session?.user) {
      setUser(result.session.user);
      if (result.profile) setProfile(result.profile);
      else await loadUserProfile(result.session.user);
    }
    return result;
  };

  const login = async (credentials) => {
    const result = await loginUser(credentials);
    if (result.session?.user) {
      setUser(result.session.user);
      const prof = result.profile || (await loadUserProfile(result.session.user));
      return { ...result, profile: prof };
    }
    return result;
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
  };

  const saveProfile = async (updates) => {
    if (!user) throw new Error('Not authenticated.');
    const updated = await updateProfile(user.id, updates);
    setProfile(updated);
    return updated;
  };

  const refreshProfile = async () => {
    if (user) return loadUserProfile(user);
    return null;
  };

  const value = {
    user,
    profile,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: profile?.role === 'admin',
    isSupabaseConfigured,
    register,
    login,
    logout,
    saveProfile,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
