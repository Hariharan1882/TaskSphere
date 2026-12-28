import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ListTodo, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { taskApi } from '../services/api';
import type { TaskDto, TaskStatus } from '../types';
import { EmptyState } from '../components/ui/EmptyState';
import { PRIORITY_META, STATUS_META, exportTasksToCsv, formatShortDate, isOverdue } from '../utils/helpers';

export const MyTasksPage: React.FC = () => {
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [onlyMine, setOnlyMine] = useState(true);

  useEffect(() => {
    if (!activeWorkspace) return;
    taskApi.listByWorkspace(activeWorkspace.id).then(setTasks).catch(() => {});
  }, [activeWorkspace?.id]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (onlyMine && t.assignee?.id !== user?.id) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !t.taskKey.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, onlyMine, statusFilter, search, user?.id]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Tasks</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Showing {filtered.length} {onlyMine ? 'assigned to you' : 'workspace'} tasks
          </p>
        </div>
        <button className="btn-secondary text-xs" onClick={() => exportTasksToCsv(filtered)}>
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input pl-9 py-1.5 text-xs" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input py-1.5 text-xs sm:w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as TaskStatus | '')}>
          <option value="">All statuses</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="DONE">Done</option>
        </select>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer px-1">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="rounded text-teal-600 focus:ring-teal-500" />
          Assigned to me only
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-6 w-6" />}
          title="No matching tasks"
          description="Try clearing filters or open a project board to add new deliverables."
        />
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((t) => (
            <Link
              key={t.id}
              to={`/projects/${t.projectId}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_META[t.status].dot}`} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{t.title}</p>
                  <p className="text-[11px] text-slate-500">
                    <span className="font-mono">{t.taskKey}</span> · {t.projectName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pl-5 sm:pl-0 shrink-0">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_META[t.status].badge}`}>
                  {STATUS_META[t.status].label}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_META[t.priority].badge}`}>
                  {PRIORITY_META[t.priority].label}
                </span>
                <span className={`text-[11px] w-14 text-right ${isOverdue(t.dueDate, t.status) ? 'text-rose-600 font-semibold' : 'text-slate-400'}`}>
                  {formatShortDate(t.dueDate)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
