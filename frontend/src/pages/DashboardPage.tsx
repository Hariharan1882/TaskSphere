import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListChecks,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { dashboardApi, workspaceApi, getErrorMessage } from '../services/api';
import type { DashboardSummaryDto } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { PRIORITY_META, STATUS_META, formatShortDate, timeAgo } from '../utils/helpers';
import toast from 'react-hot-toast';

const STATUS_COLORS: Record<string, string> = {
  TODO: '#94a3b8',
  IN_PROGRESS: '#0284c7',
  IN_REVIEW: '#d97706',
  DONE: '#059669',
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: '#94a3b8',
  MEDIUM: '#0284c7',
  HIGH: '#d97706',
  URGENT: '#e11d48',
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { activeWorkspace, workspaces, refreshWorkspaces, setActiveWorkspaceId } = useWorkspace();
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingWs, setCreatingWs] = useState(false);

  useEffect(() => {
    setLoading(true);
    dashboardApi
      .summary(activeWorkspace?.id)
      .then(setSummary)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeWorkspace?.id]);

  const handleQuickCreateWs = async () => {
    setCreatingWs(true);
    try {
      const ws = await workspaceApi.create({
        name: `${user?.fullName.split(' ')[0] || 'My'}'s Workspace`,
        description: 'Default team workspace',
        colorHex: '#0F766E',
      });
      await refreshWorkspaces();
      setActiveWorkspaceId(ws.id);
      toast.success('Workspace created!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreatingWs(false);
    }
  };

  if (!loading && workspaces.length === 0) {
    return (
      <div className="max-w-2xl mx-auto mt-10">
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="Welcome to TaskSphere!"
          description="Create your first workspace to organize projects, invite teammates, and collaborate on live Kanban boards."
          action={
            <button className="btn-primary" onClick={handleQuickCreateWs} disabled={creatingWs}>
              <Plus className="h-4 w-4" />
              {creatingWs ? 'Creating...' : 'Create First Workspace'}
            </button>
          }
        />
      </div>
    );
  }

  const statusData = Object.entries(summary?.tasksByStatus || {}).map(([key, value]) => ({
    name: STATUS_META[key as keyof typeof STATUS_META]?.label || key,
    key,
    value,
  }));

  const priorityData = Object.entries(summary?.tasksByPriority || {}).map(([key, value]) => ({
    name: PRIORITY_META[key as keyof typeof PRIORITY_META]?.label || key,
    key,
    value,
  }));

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Good to see you, {user?.fullName.split(' ')[0]}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Live overview of {activeWorkspace?.name || 'your workspaces'} · {summary?.completionRate ?? 0}% completion rate
          </p>
        </div>
        <Link to="/projects" className="btn-primary self-start sm:self-auto">
          <FolderKanban className="h-4 w-4" /> Open Projects
        </Link>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Tasks', value: summary?.totalTasks ?? 0, icon: ListChecks, sub: `${summary?.projectCount ?? 0} active projects`, accent: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50 dark:text-teal-400' },
            { label: 'In Progress', value: summary?.inProgressTasks ?? 0, icon: Clock, sub: 'Currently moving', accent: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400' },
            { label: 'Completed', value: summary?.completedTasks ?? 0, icon: CheckCircle2, sub: `${summary?.completionRate ?? 0}% of total`, accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' },
            { label: 'Overdue', value: summary?.overdueTasks ?? 0, icon: AlertCircle, sub: 'Needs attention', accent: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400' },
          ].map(({ label, value, icon: Icon, sub, accent }) => (
            <div key={label} className="card p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3">
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Tasks by Status</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Distribution across workflow stages</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.12)' }}
                  contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[entry.key] || '#0d9488'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Tasks by Priority</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Focus breakdown by urgency level</p>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="60%" height="100%">
              <PieChart>
                <Pie
                  data={priorityData.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {priorityData
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.key} fill={PRIORITY_COLORS[entry.key] || '#0d9488'} />
                    ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-[40%] space-y-2.5 pl-2">
              {priorityData.map((p) => (
                <div key={p.key} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[p.key] }} />
                    {p.name}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">{p.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Tasks & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Upcoming Deliverables</h2>
            <Link to="/tasks" className="text-xs font-medium text-teal-600 hover:text-teal-700 inline-flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {!summary || summary.upcomingTasks.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">All caught up! No pending tasks.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.upcomingTasks.map((t) => (
                <Link
                  key={t.id}
                  to={`/projects/${t.projectId}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_META[t.status].dot}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{t.title}</p>
                      <p className="text-[11px] text-slate-500">
                        <span className="font-mono">{t.taskKey}</span> · {t.projectName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`hidden sm:inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_META[t.priority].badge}`}>
                      {PRIORITY_META[t.priority].label}
                    </span>
                    <span className="text-[11px] text-slate-400 w-12 text-right">{formatShortDate(t.dueDate)}</span>
                    {t.assignee && <Avatar name={t.assignee.fullName} size="xs" />}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h2>
          {!summary || summary.recentActivities.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Activity will appear here as your team works.</p>
          ) : (
            <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
              {summary.recentActivities.map((a) => (
                <div key={a.id} className="flex items-start gap-2.5 text-xs">
                  <Avatar name={a.actor.fullName} size="xs" />
                  <div className="min-w-0">
                    <p className="text-slate-700 dark:text-slate-300 leading-snug">{a.summary}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{timeAgo(a.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
