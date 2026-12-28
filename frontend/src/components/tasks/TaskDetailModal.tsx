import React, { useEffect, useState } from 'react';
import {
  Activity,
  Download,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Avatar } from '../ui/Avatar';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { taskApi, getErrorMessage } from '../../services/api';
import type {
  ActivityLogDto,
  AttachmentDto,
  CommentDto,
  TaskDto,
  TaskPriority,
  TaskStatus,
  WorkspaceMemberDto,
} from '../../types';
import { formatBytes, timeAgo } from '../../utils/helpers';
import toast from 'react-hot-toast';

interface Props {
  task: TaskDto | null;
  members: WorkspaceMemberDto[];
  onClose: () => void;
  onUpdated: (task: TaskDto) => void;
  onDeleted: (taskId: number) => void;
}

export const TaskDetailModal: React.FC<Props> = ({ task, members, onClose, onUpdated, onDeleted }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('TODO');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [dueDate, setDueDate] = useState('');
  const [labels, setLabels] = useState('');

  const [tab, setTab] = useState<'comments' | 'attachments' | 'activity'>('comments');
  const [comments, setComments] = useState<CommentDto[]>([]);
  const [attachments, setAttachments] = useState<AttachmentDto[]>([]);
  const [activities, setActivities] = useState<ActivityLogDto[]>([]);
  const [newComment, setNewComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description || '');
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assignee?.id ? String(task.assignee.id) : '');
    setDueDate(task.dueDate || '');
    setLabels(task.labels || '');

    Promise.all([
      taskApi.comments(task.id),
      taskApi.attachments(task.id),
      taskApi.activity(task.id),
    ])
      .then(([c, a, act]) => {
        setComments(c);
        setAttachments(a);
        setActivities(act);
      })
      .catch(() => {});
  }, [task?.id]);

  if (!task) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await taskApi.update(task.id, {
        title,
        description,
        status,
        priority,
        labels,
        assigneeId: assigneeId ? Number(assigneeId) : undefined,
        clearAssignee: !assigneeId,
        dueDate: dueDate || undefined,
        clearDueDate: !dueDate,
      });
      onUpdated(updated);
      toast.success('Task saved');
      setActivities(await taskApi.activity(task.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const added = await taskApi.addComment(task.id, newComment.trim());
      setComments((prev) => [...prev, added]);
      setNewComment('');
      onUpdated({ ...task, commentCount: task.commentCount + 1 });
      setActivities(await taskApi.activity(task.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const att = await taskApi.uploadAttachment(task.id, file);
      setAttachments((prev) => [att, ...prev]);
      onUpdated({ ...task, attachmentCount: task.attachmentCount + 1 });
      toast.success(`Uploaded "${att.originalName}"`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteTask = async () => {
    try {
      await taskApi.delete(task.id);
      toast.success(`Deleted ${task.taskKey}`);
      onDeleted(task.id);
      setConfirmOpen(false);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <Modal
        open={Boolean(task)}
        onClose={onClose}
        title={task.taskKey}
        subtitle={`${task.projectName} · Created ${timeAgo(task.createdAt)} by ${task.reporter.fullName}`}
        size="xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <label className="label">Task Title</label>
              <input className="input text-base font-medium" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                className="input min-h-[110px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add detailed notes or acceptance criteria..."
              />
            </div>

            {/* Tabs */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800 mb-4">
                {[
                  { id: 'comments', label: `Comments (${comments.length})`, icon: MessageSquare },
                  { id: 'attachments', label: `Files (${attachments.length})`, icon: Paperclip },
                  { id: 'activity', label: `History (${activities.length})`, icon: Activity },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setTab(id as typeof tab)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition -mb-px ${
                      tab === id
                        ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'comments' && (
                <div className="space-y-3">
                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <input
                      className="input"
                      placeholder="Write a comment or update..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                    />
                    <button type="submit" className="btn-primary shrink-0 px-3" disabled={!newComment.trim()}>
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {comments.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">No comments yet. Start the discussion!</p>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} className="flex gap-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3">
                          <Avatar name={c.author.fullName} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">{c.author.fullName}</span>
                              <span className="text-[10px] text-slate-400">{timeAgo(c.createdAt)}</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{c.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'attachments' && (
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-4 py-4 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-teal-500 hover:text-teal-600 transition">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? 'Uploading...' : 'Click to attach a file (max 10 MB)'}</span>
                    <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
                  </label>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {attachments.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3 text-center">No attachments yet.</p>
                    ) : (
                      attachments.map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-900 dark:text-white">{a.originalName}</p>
                            <p className="text-[10px] text-slate-400">
                              {formatBytes(a.fileSize)} · {a.uploadedBy.fullName}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => taskApi.downloadAttachment(a.id, a.originalName)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-600 dark:hover:bg-slate-800"
                              title="Download"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={async () => {
                                await taskApi.deleteAttachment(a.id);
                                setAttachments((prev) => prev.filter((x) => x.id !== a.id));
                                onUpdated({ ...task, attachmentCount: Math.max(0, task.attachmentCount - 1) });
                              }}
                              className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                              title="Remove"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'activity' && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {activities.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No history recorded yet.</p>
                  ) : (
                    activities.map((act) => (
                      <div key={act.id} className="flex items-start gap-2.5 text-xs">
                        <Avatar name={act.actor.fullName} size="xs" />
                        <div className="min-w-0">
                          <p className="text-slate-700 dark:text-slate-300">{act.summary}</p>
                          <p className="text-[10px] text-slate-400">{timeAgo(act.createdAt)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Side Meta column */}
          <div className="space-y-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 p-4 border border-slate-100 dark:border-slate-800 h-fit">
            <div>
              <label className="label">Status</label>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="label">Assignee</label>
              <select className="input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due Date</label>
              <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div>
              <label className="label">Labels</label>
              <input className="input" placeholder="design, api" value={labels} onChange={(e) => setLabels(e.target.value)} />
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button className="btn-primary w-full" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Task
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDeleteTask}
        title={`Delete ${task.taskKey}?`}
        description="This will permanently delete the task, its comments, and all attached files."
      />
    </>
  );
};
