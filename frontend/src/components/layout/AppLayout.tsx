import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Moon,
  Plus,
  Settings,
  Sun,
  Users,
  Wifi,
  WifiOff,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { workspaceApi, getErrorMessage } from '../../services/api';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'My Tasks', icon: ListTodo },
  { to: '/team', label: 'Team', icon: Users },
  { to: '/notifications', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const WORKSPACE_COLORS = ['#0F766E', '#0284C7', '#D97706', '#059669', '#E11D48', '#475569'];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    unreadCount,
    wsConnected,
    refreshWorkspaces,
  } = useWorkspace();
  const navigate = useNavigate();

  const [wsOpen, setWsOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [wsColor, setWsColor] = useState(WORKSPACE_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    setSaving(true);
    try {
      const created = await workspaceApi.create({ name: wsName, description: wsDesc, colorHex: wsColor });
      await refreshWorkspaces();
      setActiveWorkspaceId(created.id);
      setCreateOpen(false);
      setWsName('');
      setWsDesc('');
      toast.success(`Workspace "${created.name}" created`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {/* Brand */}
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shadow-sm">
            <Layers className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">TaskSphere</span>
            <span className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider">Workspace Suite</span>
          </div>
        </div>

        {/* Workspace Switcher */}
        <div className="relative px-3 pt-4 pb-2">
          <button
            onClick={() => setWsOpen((o) => !o)}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-left hover:border-teal-500/50 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: activeWorkspace?.colorHex || '#0F766E' }}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {activeWorkspace?.name || 'No Workspace'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {activeWorkspace?.memberCount ?? 0} members · {activeWorkspace?.myRole ?? '—'}
                </p>
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {wsOpen && (
            <div className="absolute left-3 right-3 top-full z-30 mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-elevated">
              {workspaces.map((w) => (
                <button
                  key={w.id}
                  onClick={() => {
                    setActiveWorkspaceId(w.id);
                    setWsOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                    w.id === activeWorkspace?.id
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: w.colorHex }} />
                  <span className="truncate">{w.name}</span>
                </button>
              ))}
              <button
                onClick={() => {
                  setWsOpen(false);
                  setCreateOpen(true);
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 dark:border-slate-800 px-2.5 pt-2.5 pb-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700"
              >
                <Plus className="h-3.5 w-3.5" /> New workspace
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              {to === '/notifications' && unreadCount > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-slate-100 dark:border-slate-800 p-3">
          <div className="flex items-center justify-between gap-2 rounded-lg p-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={user?.fullName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{user?.fullName}</p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user?.jobTitle || user?.email}</p>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Log out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800 transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="safe-top flex h-14 lg:h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800/80 glass-bar px-4 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex lg:hidden h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  {activeWorkspace?.name || 'TaskSphere'}
                </p>
                <span
                  className={`lg:hidden h-2 w-2 shrink-0 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-slate-400'}`}
                  title={wsConnected ? 'Live sync active' : 'Offline'}
                />
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400">
                Real-time collaboration across web & Android
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Live Sync Indicator */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
                wsConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
              title={wsConnected ? 'Real-time sync connected' : 'Connecting to real-time sync...'}
            >
              {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {wsConnected ? 'Live' : 'Offline'}
            </span>

            <button
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <NavLink
              to="/settings"
              className="lg:hidden rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" />
            </NavLink>

            <NavLink
              to="/notifications"
              className="relative rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24 lg:px-6 lg:py-6 lg:pb-6">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation (native pill style) */}
        <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-30 flex lg:hidden items-center justify-around border-t border-slate-200/80 dark:border-slate-800/80 glass-bar px-2 py-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
          {NAV_ITEMS.slice(0, 5).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition-all active:scale-95 ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-50/90 dark:bg-teal-950/70'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {to === '/notifications' && unreadCount > 0 && (
                <span className="absolute right-2.5 top-1 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white dark:ring-slate-900" />
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Create Workspace Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Workspace"
        subtitle="Organize teams, projects, and boards in a dedicated space."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <div>
            <label className="label">Workspace Name</label>
            <input
              className="input"
              placeholder="e.g. Product Engineering"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input min-h-[80px]"
              placeholder="What does this team work on?"
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Accent Color</label>
            <div className="flex gap-2">
              {WORKSPACE_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setWsColor(c)}
                  className={`h-7 w-7 rounded-full transition ${wsColor === c ? 'ring-2 ring-offset-2 ring-teal-500 dark:ring-offset-slate-900' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
