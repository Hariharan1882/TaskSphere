import { format, formatDistanceToNow, isPast, isToday, parseISO } from 'date-fns';
import type { TaskDto, TaskPriority, TaskStatus } from '../types';

export function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AVATAR_COLORS = [
  'bg-teal-600',
  'bg-sky-600',
  'bg-amber-600',
  'bg-emerald-600',
  'bg-rose-600',
  'bg-slate-600',
];

export function avatarBg(seed: string | number): string {
  const s = String(seed);
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = s.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export const STATUS_META: Record<TaskStatus, { label: string; dot: string; badge: string }> = {
  TODO: {
    label: 'To Do',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    dot: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  IN_REVIEW: {
    label: 'In Review',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  DONE: {
    label: 'Done',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};

export const PRIORITY_META: Record<TaskPriority, { label: string; badge: string }> = {
  LOW: {
    label: 'Low',
    badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
  MEDIUM: {
    label: 'Medium',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  HIGH: {
    label: 'High',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  URGENT: {
    label: 'Urgent',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
};

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), 'MMM d');
  } catch {
    return dateStr;
  }
}

export function isOverdue(dateStr?: string, status?: TaskStatus): boolean {
  if (!dateStr || status === 'DONE') return false;
  try {
    const d = parseISO(dateStr);
    return isPast(d) && !isToday(d);
  } catch {
    return false;
  }
}

export function timeAgo(iso?: string): string {
  if (!iso) return '';
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return '';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function exportTasksToCsv(tasks: TaskDto[], filename = 'tasksphere-tasks.csv') {
  const headers = ['Key', 'Title', 'Project', 'Status', 'Priority', 'Assignee', 'Due Date', 'Est. Hours', 'Labels'];
  const escape = (v: string | number | undefined) => {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = tasks.map((t) => [
    t.taskKey,
    t.title,
    t.projectName,
    t.status,
    t.priority,
    t.assignee?.fullName ?? 'Unassigned',
    t.dueDate ?? '',
    t.estimatedHours ?? '',
    t.labels ?? '',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
