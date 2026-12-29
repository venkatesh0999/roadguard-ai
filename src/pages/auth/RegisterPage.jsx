import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone,
      });

      if (res.needsEmailConfirmation) {
        setEmailSent(true);
        toast.success('Verification email sent! Please check your inbox.');
      } else {
        toast.success('Account created successfully!');
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (emailSent) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <div className="card max-w-md p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Verify Your Email
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            We sent a confirmation link to <strong>{form.email}</strong>. Click the link to activate
            your RoadGuard AI account and sign in.
          </p>
          <Link to="/login" className="btn-primary mt-6 w-full">
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <Logo size="lg" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Create Your Free Account
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Join citizens reporting and tracking road repairs with zero fees.
          </p>
        </div>

        <SupabaseNotice compact />

        <div className="card p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="reg-name" className="label-text">Full Name *</label>
              <input
                id="reg-name"
                type="text"
                required
                value={form.fullName}
                onChange={update('fullName')}
                placeholder="e.g. Aarav Sharma"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="label-text">Email Address *</label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="label-text">Phone Number (optional)</label>
              <input
                id="reg-phone"
                type="tel"
                value={form.phone}
                onChange={update('phone')}
                placeholder="+91 98765 43210"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="label-text">Password *</label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Minimum 6 characters"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="label-text">Confirm Password *</label>
              <input
                id="reg-confirm"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={update('confirmPassword')}
                placeholder="Re-enter password"
                className="input-field"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            By registering, you agree to our{' '}
            <Link to="/terms" className="underline hover:text-electric-600">Terms</Link> and{' '}
            <Link to="/privacy" className="underline hover:text-electric-600">Privacy Policy</Link>.
          </p>

          <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-electric-600 hover:underline dark:text-electric-400">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
