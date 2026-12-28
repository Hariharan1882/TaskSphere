import React, { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { workspaceApi, getErrorMessage } from '../services/api';
import type { WorkspaceRole } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { timeAgo } from '../utils/helpers';
import toast from 'react-hot-toast';

export const TeamPage: React.FC = () => {
  const { activeWorkspace, members, refreshWorkspaceData } = useWorkspace();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WorkspaceRole>('MEMBER');
  const [saving, setSaving] = useState(false);

  const canManage = activeWorkspace?.myRole === 'OWNER' || activeWorkspace?.myRole === 'ADMIN';

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSaving(true);
    try {
      await workspaceApi.invite(activeWorkspace.id, { email, role });
      await refreshWorkspaceData();
      setInviteOpen(false);
      setEmail('');
      toast.success(`Invited ${email} to ${activeWorkspace.name}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (memberId: number, name: string) => {
    if (!activeWorkspace) return;
    try {
      await workspaceApi.removeMember(activeWorkspace.id, memberId);
      await refreshWorkspaceData();
      toast.success(`Removed ${name}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Team Members</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {members.length} members in {activeWorkspace?.name || 'workspace'}
          </p>
        </div>
        {canManage && (
          <button className="btn-primary self-start sm:self-auto" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" /> Invite Member
          </button>
        )}
      </div>

      <div className="card divide-y divide-slate-100 dark:divide-slate-800">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar name={m.fullName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{m.fullName}</p>
                <p className="truncate text-xs text-slate-500">{m.email} · {m.jobTitle || 'Team Member'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right hidden sm:block">
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                  {m.role}
                </span>
                <p className="mt-1 text-[10px] text-slate-400">Joined {timeAgo(m.joinedAt)}</p>
              </div>
              {canManage && m.role !== 'OWNER' && (
                <button
                  onClick={() => handleRemove(m.id, m.fullName)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition"
                  title="Remove member"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Team Member" subtitle="Add a registered TaskSphere user by email.">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="label">Email Address *</label>
            <input type="email" className="input" placeholder="teammate@tasksphere.io" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="label">Workspace Role</label>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as WorkspaceRole)}>
              <option value="ADMIN">Admin (manage projects & members)</option>
              <option value="MEMBER">Member (create & edit tasks)</option>
              <option value="VIEWER">Viewer (read-only access)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setInviteOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Inviting...' : 'Send Invite'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
