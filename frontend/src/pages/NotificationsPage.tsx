import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { dashboardApi, getErrorMessage } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import type { NotificationDto } from '../types';
import { EmptyState } from '../components/ui/EmptyState';
import { timeAgo } from '../utils/helpers';
import toast from 'react-hot-toast';

export const NotificationsPage: React.FC = () => {
  const { refreshUnreadCount } = useWorkspace();
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    dashboardApi
      .notifications()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    try {
      await dashboardApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      refreshUnreadCount();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markAll = async () => {
    try {
      await dashboardApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      refreshUnreadCount();
      toast.success('All notifications marked read');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Real-time task assignments, comments, and workspace alerts.</p>
        </div>
        {items.some((i) => !i.read) && (
          <button className="btn-secondary text-xs" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {!loading && items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="When teammates assign tasks, move cards, or leave comments, real-time notifications will appear here."
        />
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((n) => (
            <button
              key={n.id}
              onClick={() => !n.read && markRead(n.id)}
              className={`w-full text-left flex items-start gap-3 p-4 transition ${
                n.read ? 'opacity-70' : 'bg-teal-50/40 dark:bg-teal-950/15'
              } hover:bg-slate-50 dark:hover:bg-slate-800/40`}
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-slate-300 dark:bg-slate-700' : 'bg-teal-500'}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  <span className="text-[10px] text-slate-400 shrink-0">{timeAgo(n.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
