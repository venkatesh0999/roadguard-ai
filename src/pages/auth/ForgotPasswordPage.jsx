import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck, ArrowLeft, KeyRound } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { sendPasswordReset } from '../../services/authService';
import { useToast } from '../../contexts/ToastContext';

export function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
      toast.success('Password reset instructions sent to your email.');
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
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Forgot your password?
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Enter your registered email and we&apos;ll send a secure reset link.
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          {sent ? (
            <div className="space-y-4 text-center">
              <MailCheck className="mx-auto h-12 w-12 text-emerald-500" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Check Your Inbox</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                If an account exists for <strong>{email}</strong>, a password reset link has been sent.
              </p>
              <Link to="/login" className="btn-primary w-full">
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="reset-email" className="label-text">Email Address</label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                <KeyRound className="h-4 w-4" />
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
              <Link
                to="/login"
                className="flex items-center justify-center gap-1.5 pt-2 text-sm font-medium text-slate-600 hover:text-electric-600 dark:text-slate-400"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Sign In
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
