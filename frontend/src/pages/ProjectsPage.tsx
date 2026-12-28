import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FolderKanban, Plus, Search, Users } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { projectApi, getErrorMessage } from '../services/api';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { formatShortDate } from '../utils/helpers';
import toast from 'react-hot-toast';

const COLORS = ['#0D9488', '#0284C7', '#D97706', '#059669', '#E11D48', '#475569'];

export const ProjectsPage: React.FC = () => {
  const { activeWorkspace, projects, refreshWorkspaceData } = useWorkspace();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [colorHex, setColorHex] = useState(COLORS[0]);
  const [saving, setSaving] = useState(false);

  const filtered = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.projectKey.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSaving(true);
    try {
      await projectApi.create(activeWorkspace.id, {
        name,
        projectKey: projectKey.toUpperCase(),
        description,
        colorHex,
        dueDate: dueDate || undefined,
      });
      await refreshWorkspaceData();
      setCreateOpen(false);
      setName('');
      setProjectKey('');
      setDescription('');
      setDueDate('');
      toast.success(`Project "${name}" created`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Projects</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {projects.length} projects in {activeWorkspace?.name || 'workspace'}
          </p>
        </div>
        <button className="btn-primary self-start sm:self-auto" onClick={() => setCreateOpen(true)} disabled={!activeWorkspace}>
          <Plus className="h-4 w-4" /> New Project
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          className="input pl-9"
          placeholder="Search projects or keys..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No projects yet"
          description="Create a project to unlock its dedicated Kanban board, task tracker, comments, and live sync."
          action={
            <button className="btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="card group p-5 flex flex-col justify-between transition hover:-translate-y-0.5 hover:border-teal-500/50"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ backgroundColor: p.colorHex }}
                  >
                    {p.projectKey}
                  </span>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    {p.status}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition">
                  {p.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[32px]">
                  {p.description || 'No description added.'}
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="text-slate-500">{p.completedTasks} / {p.totalTasks} tasks done</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{p.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${p.progressPercent}%`, backgroundColor: p.colorHex }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {p.memberCount} members</span>
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatShortDate(p.dueDate)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Project" subtitle="Launch a new Kanban board in your workspace.">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="label">Project Name *</label>
              <input
                className="input"
                placeholder="e.g. Mobile App v2"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!projectKey) {
                    setProjectKey(
                      e.target.value
                        .replace(/[^A-Za-z0-9]/g, '')
                        .slice(0, 4)
                        .toUpperCase()
                    );
                  }
                }}
                required
              />
            </div>
            <div>
              <label className="label">Key *</label>
              <input
                className="input font-mono uppercase"
                placeholder="MOB"
                maxLength={10}
                value={projectKey}
                onChange={(e) => setProjectKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                required
              />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[80px]" placeholder="Project scope and goals..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Target Date</label>
              <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div>
              <label className="label">Color</label>
              <div className="flex gap-2 pt-1.5">
                {COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColorHex(c)}
                    className={`h-6 w-6 rounded-full ${colorHex === c ? 'ring-2 ring-offset-2 ring-teal-500 dark:ring-offset-slate-900' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create Project'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
