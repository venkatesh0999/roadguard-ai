import { useEffect, useState } from 'react';
import { ShieldCheck, Users } from 'lucide-react';
import { getAllUsersAdmin } from '../../services/adminService';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../contexts/ToastContext';
import { formatDate } from '../../utils/sanitize';

export function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getAllUsersAdmin()
      .then(setUsers)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Registered Users
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          View registered citizen and administrator accounts. Role escalation is locked to SQL database administration for maximum security.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : users.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          <Users className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          No users registered yet.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500 dark:border-navy-800 dark:bg-navy-950/60">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">City</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-navy-800/40">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {u.full_name || 'Citizen User'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{u.city || '—'}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-electric-50 text-electric-700 dark:bg-electric-500/15 dark:text-electric-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-navy-800 dark:text-slate-300'
                        }`}
                      >
                        {u.role === 'admin' && <ShieldCheck className="h-3.5 w-3.5" />}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
