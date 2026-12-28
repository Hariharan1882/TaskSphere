import axios from 'axios';
import type {
  ActivityLogDto,
  AttachmentDto,
  AuthResponse,
  CommentDto,
  DashboardSummaryDto,
  NotificationDto,
  ProjectDto,
  ProjectStatus,
  TaskDto,
  TaskPriority,
  TaskStatus,
  UserDto,
  WorkspaceDto,
  WorkspaceMemberDto,
  WorkspaceRole,
} from '../types';

const SERVER_URL_KEY = 'tasksphere_server_url';

export function getCustomServerUrl(): string {
  return (localStorage.getItem(SERVER_URL_KEY) || '').trim().replace(/\/+$/, '');
}

export function setCustomServerUrl(url: string) {
  const cleaned = url.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
  if (cleaned) localStorage.setItem(SERVER_URL_KEY, cleaned);
  else localStorage.removeItem(SERVER_URL_KEY);
}

export function getApiBaseUrl(): string {
  const custom = getCustomServerUrl();
  if (custom) return `${custom}/api`;
  return import.meta.env.VITE_API_BASE_URL || '/api';
}

export function getWsUrl(): string {
  const custom = getCustomServerUrl();
  if (custom) return `${custom}/ws`;
  return import.meta.env.VITE_WS_URL || '/ws';
}

export const API_BASE_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 90000,
});

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  const token = localStorage.getItem('tasksphere_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
      localStorage.removeItem('tasksphere_token');
      window.dispatchEvent(new Event('tasksphere:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; details?: Record<string, string> } | undefined;
    if (data?.details && Object.keys(data.details).length > 0) {
      return Object.values(data.details)[0];
    }
    if (data?.message) return data.message;
    if (err.code === 'ECONNABORTED') return 'Cloud server is still waking up. Please wait a few seconds and try again.';
    if (!err.response) return 'Cannot reach the server. Check your internet connection or tap Configure Backend Server URL.';
  }
  return fallback;
}

export const authApi = {
  register: (payload: { fullName: string; email: string; password: string; jobTitle?: string }) =>
    api.post<AuthResponse>('/auth/register', payload).then((r) => r.data),
  login: (payload: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', payload).then((r) => r.data),
  me: () => api.get<UserDto>('/auth/me').then((r) => r.data),
  updateProfile: (payload: { fullName: string; jobTitle?: string; avatarUrl?: string }) =>
    api.put<UserDto>('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', payload).then((r) => r.data),
};

export const workspaceApi = {
  list: () => api.get<WorkspaceDto[]>('/workspaces').then((r) => r.data),
  create: (payload: { name: string; description?: string; colorHex?: string }) =>
    api.post<WorkspaceDto>('/workspaces', payload).then((r) => r.data),
  update: (id: number, payload: { name: string; description?: string; colorHex?: string }) =>
    api.put<WorkspaceDto>(`/workspaces/${id}`, payload).then((r) => r.data),
  delete: (id: number) => api.delete(`/workspaces/${id}`),
  members: (id: number) => api.get<WorkspaceMemberDto[]>(`/workspaces/${id}/members`).then((r) => r.data),
  invite: (id: number, payload: { email: string; role: WorkspaceRole }) =>
    api.post<WorkspaceMemberDto>(`/workspaces/${id}/members/invite`, payload).then((r) => r.data),
  updateRole: (id: number, memberId: number, role: WorkspaceRole) =>
    api.patch<WorkspaceMemberDto>(`/workspaces/${id}/members/${memberId}/role`, { role }).then((r) => r.data),
  removeMember: (id: number, memberId: number) =>
    api.delete(`/workspaces/${id}/members/${memberId}`),
  activity: (id: number) => api.get<ActivityLogDto[]>(`/workspaces/${id}/activity`).then((r) => r.data),
};

export const projectApi = {
  listByWorkspace: (workspaceId: number) =>
    api.get<ProjectDto[]>(`/workspaces/${workspaceId}/projects`).then((r) => r.data),
  get: (projectId: number) => api.get<ProjectDto>(`/projects/${projectId}`).then((r) => r.data),
  create: (
    workspaceId: number,
    payload: { name: string; projectKey: string; description?: string; status?: ProjectStatus; colorHex?: string; dueDate?: string }
  ) => api.post<ProjectDto>(`/workspaces/${workspaceId}/projects`, payload).then((r) => r.data),
  update: (
    projectId: number,
    payload: { name: string; projectKey: string; description?: string; status?: ProjectStatus; colorHex?: string; dueDate?: string }
  ) => api.put<ProjectDto>(`/projects/${projectId}`, payload).then((r) => r.data),
  delete: (projectId: number) => api.delete(`/projects/${projectId}`),
};

export const taskApi = {
  listByWorkspace: (workspaceId: number) =>
    api.get<TaskDto[]>(`/workspaces/${workspaceId}/tasks`).then((r) => r.data),
  list: (
    projectId: number,
    params?: { status?: TaskStatus; priority?: TaskPriority; assigneeId?: number; search?: string }
  ) => api.get<TaskDto[]>(`/projects/${projectId}/tasks`, { params }).then((r) => r.data),
  create: (
    projectId: number,
    payload: {
      title: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      dueDate?: string;
      estimatedHours?: number;
      labels?: string;
      assigneeId?: number;
    }
  ) => api.post<TaskDto>(`/projects/${projectId}/tasks`, payload).then((r) => r.data),
  get: (taskId: number) => api.get<TaskDto>(`/tasks/${taskId}`).then((r) => r.data),
  update: (
    taskId: number,
    payload: {
      title?: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      dueDate?: string;
      estimatedHours?: number;
      labels?: string;
      assigneeId?: number;
      clearAssignee?: boolean;
      clearDueDate?: boolean;
    }
  ) => api.put<TaskDto>(`/tasks/${taskId}`, payload).then((r) => r.data),
  move: (taskId: number, status: TaskStatus, positionIndex: number) =>
    api.patch<TaskDto>(`/tasks/${taskId}/move`, { status, positionIndex }).then((r) => r.data),
  delete: (taskId: number) => api.delete(`/tasks/${taskId}`),
  comments: (taskId: number) => api.get<CommentDto[]>(`/tasks/${taskId}/comments`).then((r) => r.data),
  addComment: (taskId: number, content: string) =>
    api.post<CommentDto>(`/tasks/${taskId}/comments`, { content }).then((r) => r.data),
  deleteComment: (taskId: number, commentId: number) =>
    api.delete(`/tasks/${taskId}/comments/${commentId}`),
  attachments: (taskId: number) => api.get<AttachmentDto[]>(`/tasks/${taskId}/attachments`).then((r) => r.data),
  uploadAttachment: (taskId: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<AttachmentDto>(`/tasks/${taskId}/attachments`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  downloadAttachment: async (attachmentId: number, filename: string) => {
    const res = await api.get(`/attachments/${attachmentId}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  },
  deleteAttachment: (attachmentId: number) => api.delete(`/attachments/${attachmentId}`),
  activity: (taskId: number) => api.get<ActivityLogDto[]>(`/tasks/${taskId}/activity`).then((r) => r.data),
};

export const dashboardApi = {
  summary: (workspaceId?: number) =>
    api.get<DashboardSummaryDto>('/dashboard/summary', { params: workspaceId ? { workspaceId } : undefined }).then((r) => r.data),
  notifications: () => api.get<NotificationDto[]>('/notifications').then((r) => r.data),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count').then((r) => r.data.count),
  markRead: (id: number) => api.patch<NotificationDto>(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.post('/notifications/read-all'),
};
