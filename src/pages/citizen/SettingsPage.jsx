import { useState } from 'react';
import { Sun, Moon, Bell, LockKeyhole, Database, Trash2 } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { updatePassword } from '../../services/authService';
import { localStore } from '../../services/localStore';
import { isSupabaseConfigured } from '../../config/supabase';

export function SettingsPage() {
  const { isDark, toggleTheme } = useTheme();
  const { profile, saveProfile, logout } = useAuth();
  const { toast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPw, setUpdatingPw] = useState(false);

  const handleNotificationToggle = async (key) => {
    try {
      await saveProfile({ [key]: !profile?.[key] });
      toast.success('Notification preference saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setUpdatingPw(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingPw(false);
    }
  };

  const handleClearLocalPreview = async () => {
    localStore.resetAll();
    toast.info('Local preview data cleared.');
    await logout();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Customize appearance, notification preferences, and account security.
        </p>
      </div>

      {/* Theme */}
      <div className="card flex items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-3">
          {isDark ? (
            <Moon className="h-5 w-5 text-electric-400" />
          ) : (
            <Sun className="h-5 w-5 text-orange-500" />
          )}
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Appearance</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Currently using {isDark ? 'Dark Mode' : 'Light Mode'}
            </p>
          </div>
        </div>
        <button type="button" onClick={toggleTheme} className="btn-secondary text-xs">
          Switch to {isDark ? 'Light' : 'Dark'}
        </button>
      </div>

      {/* Notifications */}
      <div className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Bell className="h-5 w-5 text-electric-600" />
          Notification Preferences
        </h2>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-navy-950">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Status Update Alerts</p>
            <p className="text-xs text-slate-500">Receive alerts when reports are verified or repaired.</p>
          </div>
          <input
            type="checkbox"
            checked={profile?.notification_status_updates ?? true}
            onChange={() => handleNotificationToggle('notification_status_updates')}
            className="h-4.5 w-4.5 accent-electric-600"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-navy-950">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Email Summaries</p>
            <p className="text-xs text-slate-500">Optional preference stored for email notifications.</p>
          </div>
          <input
            type="checkbox"
            checked={profile?.notification_email ?? true}
            onChange={() => handleNotificationToggle('notification_email')}
            className="h-4.5 w-4.5 accent-electric-600"
          />
        </label>
      </div>

      {/* Password */}
      <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <LockKeyhole className="h-5 w-5 text-electric-600" />
          Change Password
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="set-pw">New Password</label>
            <input
              id="set-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="set-pw2">Confirm Password</label>
            <input
              id="set-pw2"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="input-field"
            />
          </div>
        </div>
        <button type="submit" disabled={updatingPw} className="btn-primary text-xs">
          {updatingPw ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {/* Backend Connection Status */}
      <div className="card space-y-3 p-6">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Database className="h-5 w-5 text-electric-600" />
          Backend Status
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {isSupabaseConfigured
            ? 'Connected to live Supabase PostgreSQL, Auth, Storage, and Row Level Security.'
            : 'Running in Local Preview Mode (browser localStorage only). Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env to switch to live Supabase.'}
        </p>
        {!isSupabaseConfigured && (
          <button type="button" onClick={handleClearLocalPreview} className="btn-danger text-xs">
            <Trash2 className="h-4 w-4" />
            Clear Local Preview Data
          </button>
        )}
      </div>
    </div>
  );
}
