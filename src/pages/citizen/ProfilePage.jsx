import { useEffect, useState } from 'react';
import { Save, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatDate } from '../../utils/sanitize';

export function ProfilePage() {
  const { user, profile, saveProfile } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ full_name: '', phone: '', city: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      full_name: profile?.full_name || '',
      phone: profile?.phone || '',
      city: profile?.city || '',
    });
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfile(form);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          My Profile
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your personal contact information. Your account role is controlled securely by the database.
        </p>
      </div>

      <div className="card flex flex-wrap items-center gap-4 p-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-electric-600 text-2xl font-extrabold text-white">
          {(profile?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {profile?.full_name || 'Citizen User'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-electric-50 px-2.5 py-0.5 font-semibold capitalize text-electric-700 dark:bg-electric-500/15 dark:text-electric-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Role: {profile?.role || 'citizen'}
            </span>
            <span className="text-slate-400">
              Joined {formatDate(profile?.created_at)}
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <User className="h-5 w-5 text-electric-600" />
          Profile Information
        </h2>

        <div>
          <label className="label-text" htmlFor="prof-name">Full Name</label>
          <input
            id="prof-name"
            type="text"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="input-field"
          />
        </div>

        <div>
          <label className="label-text" htmlFor="prof-email">Email Address (read-only)</label>
          <input
            id="prof-email"
            type="email"
            disabled
            value={user?.email || ''}
            className="input-field cursor-not-allowed opacity-70"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="prof-city">City</label>
            <input
              id="prof-city"
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Pune"
              className="input-field"
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
