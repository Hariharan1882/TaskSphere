import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Download,
  LayoutGrid,
  List,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { projectApi, taskApi, getErrorMessage } from '../services/api';
import { createStompClient, parseEvent } from '../services/websocket';
import type { ProjectDto, TaskDto, TaskPriority, TaskStatus } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { Skeleton } from '../components/ui/Skeleton';
import { CreateTaskModal } from '../components/tasks/CreateTaskModal';
import { TaskDetailModal } from '../components/tasks/TaskDetailModal';
import {
  PRIORITY_META,
  STATUS_META,
  exportTasksToCsv,
  formatShortDate,
  isOverdue,
} from '../utils/helpers';
import toast from 'react-hot-toast';

const COLUMNS: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

export const ProjectBoardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const pid = Number(projectId);
  const { members, refreshWorkspaceData } = useWorkspace();

  const [project, setProject] = useState<ProjectDto | null>(null);
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'board' | 'list'>('board');
  const [activeMobileCol, setActiveMobileCol] = useState<TaskStatus>('TODO');

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<TaskStatus>('TODO');
  const [selectedTask, setSelectedTask] = useState<TaskDto | null>(null);

  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const loadData = useCallback(async () => {
    if (!pid) return;
    try {
      const [p, t] = await Promise.all([projectApi.get(pid), taskApi.list(pid)]);
      setProject(p);
      setTasks(t);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load project board.'));
    } finally {
      setLoading(false);
    }
  }, [pid]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  // Real-time WebSocket sync for this project board
  useEffect(() => {
    if (!pid) return;
    const client = createStompClient();
    client.onConnect = () => {
      client.subscribe(`/topic/projects/${pid}`, (msg) => {
        const event = parseEvent(msg);
        if (!event) return;
        loadData();
      });
    };
    client.activate();
    return () => {
      client.deactivate();
    };
  }, [pid, loadData]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (assigneeFilter && String(t.assignee?.id ?? '') !== assigneeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          t.title.toLowerCase().includes(q) ||
          t.taskKey.toLowerCase().includes(q) ||
          (t.labels || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [tasks, priorityFilter, assigneeFilter, search]);

  const handleMove = async (taskId: number, targetStatus: TaskStatus) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing) return;

    const targetCount = tasks.filter((t) => t.status === targetStatus && t.id !== taskId).length;
    // Optimistic update
    const prevTasks = tasks;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus, positionIndex: targetCount } : t))
    );

    try {
      const updated = await taskApi.move(taskId, targetStatus, targetCount);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (existing.status !== targetStatus) {
        toast.success(`${updated.taskKey} → ${STATUS_META[targetStatus].label}`);
      }
      refreshWorkspaceData();
    } catch (err) {
      setTasks(prevTasks);
      toast.error(getErrorMessage(err));
    }
  };

  const progress = useMemo(() => {
    if (tasks.length === 0) return 0;
    const done = tasks.filter((t) => t.status === 'DONE').length;
    return Math.round((done * 100) / tasks.length);
  }, [tasks]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-80" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-4 pb-20 md:pb-0">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Link to="/projects" className="btn-secondary p-2 mt-0.5 shrink-0" title="Back to projects">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="rounded-md px-2 py-0.5 text-[10px] font-bold font-mono text-white"
                style={{ backgroundColor: project?.colorHex || '#0D9488' }}
              >
                {project?.projectKey}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {project?.name}
              </h1>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>{tasks.length} tasks</span>
              <span>·</span>
              <span className="font-medium text-teal-600 dark:text-teal-400">{progress}% complete</span>
              <div className="hidden sm:block h-1.5 w-28 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => exportTasksToCsv(filteredTasks, `${project?.projectKey || 'tasks'}.csv`)}
            className="btn-secondary text-xs py-2 px-3"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              onClick={() => setView('board')}
              className={`rounded-md p-1.5 transition ${view === 'board' ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300' : 'text-slate-500'}`}
              title="Kanban Board"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView('list')}
              className={`rounded-md p-1.5 transition ${view === 'list' ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300' : 'text-slate-500'}`}
              title="List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={() => {
              setCreateStatus('TODO');
              setCreateOpen(true);
            }}
            className="btn-primary text-xs py-2 px-3.5"
          >
            <Plus className="h-4 w-4" /> Add Task
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 max-w-xs">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9 py-1.5 text-xs"
            placeholder="Filter by title, key, label..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input py-1.5 text-xs sm:w-40"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '')}
        >
          <option value="">All priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        <select
          className="input py-1.5 text-xs sm:w-44"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
        >
          <option value="">All assignees</option>
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>{m.fullName}</option>
          ))}
        </select>
      </div>

      {/* Kanban Board View */}
      {view === 'board' ? (
        <>
          {/* Mobile Column Switcher Tabs */}
          <div className="flex md:hidden shrink-0 items-center gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1">
            {COLUMNS.map((status) => {
              const count = filteredTasks.filter((t) => t.status === status).length;
              const meta = STATUS_META[status];
              const active = activeMobileCol === status;
              return (
                <button
                  key={status}
                  onClick={() => setActiveMobileCol(status)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 border ${
                    active
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : meta.dot}`} />
                  {meta.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((status) => {
            const colTasks = filteredTasks
              .filter((t) => t.status === status)
              .sort((a, b) => a.positionIndex - b.positionIndex);
            const meta = STATUS_META[status];
            const isOver = dragOverCol === status;

            return (
              <div
                key={status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(status);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  const id = Number(e.dataTransfer.getData('text/plain')) || draggingId;
                  if (id) handleMove(id, status);
                  setDraggingId(null);
                }}
                className={`${activeMobileCol === status ? 'flex' : 'hidden md:flex'} flex-col rounded-2xl border p-3 min-h-[260px] transition ${
                  isOver
                    ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50'
                }`}
              >
                {/* Column header */}
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                      {meta.label}
                    </h2>
                    <span className="rounded-full bg-white dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setCreateStatus(status);
                      setCreateOpen(true);
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-white hover:text-teal-600 dark:hover:bg-slate-800 transition"
                    title={`Add task to ${meta.label}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Cards */}
                <div className="space-y-2.5 flex-1">
                  {colTasks.map((t) => {
                    const overdue = isOverdue(t.dueDate, t.status);
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingId(t.id);
                          e.dataTransfer.setData('text/plain', String(t.id));
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => setSelectedTask(t)}
                        className={`card cursor-pointer p-3.5 transition hover:border-teal-500/60 hover:-translate-y-0.5 active:scale-[0.99] ${
                          draggingId === t.id ? 'opacity-40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-[10px] font-medium text-slate-400">{t.taskKey}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_META[t.priority].badge}`}>
                            {PRIORITY_META[t.priority].label}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white leading-snug">{t.title}</p>

                        {t.labels && (
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {t.labels.split(',').map((lbl) => lbl.trim()).filter(Boolean).slice(0, 3).map((lbl) => (
                              <span
                                key={lbl}
                                className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                              >
                                {lbl}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 text-[11px] text-slate-400">
                            {t.dueDate && (
                              <span className={`inline-flex items-center gap-1 ${overdue ? 'text-rose-600 font-medium' : ''}`}>
                                <Calendar className="h-3 w-3" /> {formatShortDate(t.dueDate)}
                              </span>
                            )}
                            {t.commentCount > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="h-3 w-3" /> {t.commentCount}
                              </span>
                            )}
                            {t.attachmentCount > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Paperclip className="h-3 w-3" /> {t.attachmentCount}
                              </span>
                            )}
                          </div>
                          {t.assignee && <Avatar name={t.assignee.fullName} size="xs" />}
                        </div>

                        {/* Mobile-friendly quick move selector */}
                        <div className="mt-2 md:hidden" onClick={(e) => e.stopPropagation()}>
                          <select
                            className="input py-1 text-[11px]"
                            value={t.status}
                            onChange={(e) => handleMove(t.id, e.target.value as TaskStatus)}
                          >
                            {COLUMNS.map((s) => (
                              <option key={s} value={s}>Move to {STATUS_META[s].label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}

                  {colTasks.length === 0 && (
                    <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-slate-300/70 dark:border-slate-700/70 text-[11px] text-slate-400">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </>
      ) : (
        /* Table List View */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Key</th>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Assignee</th>
                  <th className="px-4 py-3 font-semibold">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTasks.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTask(t)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="px-4 py-3 font-mono text-slate-500">{t.taskKey}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{t.title}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_META[t.status].badge}`}>
                        {STATUS_META[t.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_META[t.priority].badge}`}>
                        {PRIORITY_META[t.priority].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {t.assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={t.assignee.fullName} size="xs" />
                          <span>{t.assignee.fullName}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatShortDate(t.dueDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mobile Floating Action Button */}
      <button
        onClick={() => {
          setCreateStatus(activeMobileCol);
          setCreateOpen(true);
        }}
        className="md:hidden fixed right-4 bottom-20 z-20 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-elevated hover:bg-teal-700 active:scale-95 transition"
        aria-label="Quick add task"
      >
        <Plus className="h-6 w-6" />
      </button>

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        projectId={pid}
        members={members}
        defaultStatus={createStatus}
        onCreated={(t) => {
          setTasks((prev) => [...prev, t]);
          refreshWorkspaceData();
        }}
      />

      <TaskDetailModal
        task={selectedTask}
        members={members}
        onClose={() => setSelectedTask(null)}
        onUpdated={(updated) => {
          setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
          setSelectedTask(updated);
          refreshWorkspaceData();
        }}
        onDeleted={(id) => {
          setTasks((prev) => prev.filter((t) => t.id !== id));
          refreshWorkspaceData();
        }}
      />
    </div>
  );
};
