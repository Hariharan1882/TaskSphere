import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dashboardApi, projectApi, workspaceApi } from '../services/api';
import { createStompClient, parseNotification } from '../services/websocket';
import type { ProjectDto, WorkspaceDto, WorkspaceMemberDto } from '../types';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface WorkspaceContextValue {
  workspaces: WorkspaceDto[];
  activeWorkspace: WorkspaceDto | null;
  projects: ProjectDto[];
  members: WorkspaceMemberDto[];
  unreadCount: number;
  wsConnected: boolean;
  loading: boolean;
  setActiveWorkspaceId: (id: number) => void;
  refreshWorkspaces: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<WorkspaceDto[]>([]);
  const [activeId, setActiveId] = useState<number | null>(() => {
    const saved = localStorage.getItem('tasksphere_active_workspace');
    return saved ? Number(saved) : null;
  });
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [members, setMembers] = useState<WorkspaceMemberDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const activeWorkspace = workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null;

  const refreshUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      setUnreadCount(await dashboardApi.unreadCount());
    } catch {
      /* ignore transient */
    }
  }, [user]);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setProjects([]);
      setMembers([]);
      return;
    }
    setLoading(true);
    try {
      const list = await workspaceApi.list();
      setWorkspaces(list);
      if (list.length > 0 && (!activeId || !list.some((w) => w.id === activeId))) {
        setActiveId(list[0].id);
        localStorage.setItem('tasksphere_active_workspace', String(list[0].id));
      }
    } finally {
      setLoading(false);
    }
  }, [user, activeId]);

  const refreshWorkspaceData = useCallback(async () => {
    if (!user || !activeWorkspace) {
      setProjects([]);
      setMembers([]);
      return;
    }
    const [p, m] = await Promise.all([
      projectApi.listByWorkspace(activeWorkspace.id),
      workspaceApi.members(activeWorkspace.id),
    ]);
    setProjects(p);
    setMembers(m);
  }, [user, activeWorkspace]);

  useEffect(() => {
    refreshWorkspaces();
    refreshUnreadCount();
  }, [user?.id]);

  useEffect(() => {
    refreshWorkspaceData();
  }, [activeWorkspace?.id]);

  // Real-time notifications subscription
  useEffect(() => {
    if (!user) return;
    const client = createStompClient(setWsConnected);
    client.onConnect = () => {
      setWsConnected(true);
      client.subscribe(`/topic/users/${user.id}/notifications`, (msg) => {
        const n = parseNotification(msg);
        if (n) {
          setUnreadCount((c) => c + 1);
          toast(n.title, { icon: '🔔' });
        }
      });
    };
    client.activate();
    return () => {
      client.deactivate();
    };
  }, [user?.id]);

  const setActiveWorkspaceId = (id: number) => {
    setActiveId(id);
    localStorage.setItem('tasksphere_active_workspace', String(id));
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        projects,
        members,
        unreadCount,
        wsConnected,
        loading,
        setActiveWorkspaceId,
        refreshWorkspaces,
        refreshWorkspaceData,
        refreshUnreadCount,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
