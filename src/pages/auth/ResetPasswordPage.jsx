import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LockKeyhole, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { isSupabaseConfigured, supabase } from '../../config/supabase';
import { updatePassword } from '../../services/authService';
import { useToast } from '../../contexts/ToastContext';

export function ResetPasswordPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(isSupabaseConfigured);
  const [hasSession, setHasSession] = useState(!isSupabaseConfigured);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setChecking(false);
      setHasSession(true);
      return undefined;
    }

    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true);
        setChecking(false);
      }
    });

    supabase.auth.getSession().then(({ data, error: sessionErr }) => {
      if (!active) return;
      if (sessionErr) {
        setError('This reset link is invalid or has expired. Please request a new one.');
      } else if (data?.session) {
        setHasSession(true);
      }
      setChecking(false);
    });

    // Check URL hash/query error returned by Supabase (e.g. otp_expired)
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const urlError =
      params.get('error_description') || hashParams.get('error_description');
    if (urlError) {
      setError(decodeURIComponent(urlError.replace(/\+/g, ' ')));
      setChecking(false);
    }

    return () => {
      active = false;
      authListener.subscription?.unsubscribe?.();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await updatePassword(password);
      setDone(true);
      toast.success('Password updated successfully!');
      setTimeout(() => navigate('/dashboard', { replace: true }), 1400);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <Logo size="lg" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            Set a new password
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Choose a strong password to secure your account.
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          {checking ? (
            <p className="py-8 text-center text-sm text-stone-500">Verifying recovery link...</p>
          ) : done ? (
            <div className="space-y-3 py-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">Password updated</h2>
              <p className="text-sm text-stone-500">Redirecting you to your dashboard...</p>
            </div>
          ) : !hasSession ? (
            <div className="space-y-4 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
              <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
                {error || 'Recovery session not found or link has expired.'}
              </p>
              <p className="text-xs text-stone-500">
                Request a fresh password reset email and open the link in the same browser.
              </p>
              <Link to="/forgot-password" className="btn-primary w-full">
                Request new reset link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </div>
              )}
              <div>
                <label className="label-text" htmlFor="new-pw">New Password</label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  placeholder="Minimum 6 characters"
                />
              </div>
              <div>
                <label className="label-text" htmlFor="confirm-pw">Confirm New Password</label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="input-field"
                  placeholder="Re-enter password"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                <LockKeyhole className="h-4 w-4" />
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
