import { useEffect } from 'react';
import { Bell, CheckCheck, Check, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../../contexts/NotificationContext';
import { EmptyState } from '../../components/common/EmptyState';
import { timeAgo } from '../../utils/sanitize';
import { useToast } from '../../contexts/ToastContext';

export function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead, remove, refresh } = useNotifications();
  const { toast } = useToast();

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Notifications
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {unreadCount > 0
              ? `You have ${unreadCount} unread update${unreadCount > 1 ? 's' : ''}.`
              : 'All caught up! Status updates and repair remarks appear here.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={handleMarkAll} className="btn-secondary text-xs">
            <CheckCheck className="h-4 w-4 text-electric-600" />
            Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Submit a road damage report and you will receive alerts when admins verify, assign, or complete repairs."
          action={<Link to="/report" className="btn-primary">Report a Pothole</Link>}
        />
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-navy-800">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5 ${
                !n.is_read ? 'bg-electric-50/40 dark:bg-electric-500/5' : ''
              }`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
                    n.is_read ? 'bg-slate-200 dark:bg-navy-700' : 'bg-electric-500'
                  }`}
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>{timeAgo(n.created_at)}</span>
                    {n.report_id && (
                      <Link
                        to={`/reports/${n.report_id}`}
                        className="font-semibold text-electric-600 hover:underline dark:text-electric-400"
                      >
                        View Report →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    title="Mark as read"
                    className="rounded-lg border border-slate-200 p-1.5 text-emerald-600 hover:bg-emerald-50 dark:border-navy-700 dark:hover:bg-navy-800"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(n.id)}
                  title="Delete notification"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-red-600 dark:border-navy-700 dark:hover:bg-navy-800"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
