export type UserRole = 'USER' | 'ADMIN';
export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';
export type ProjectRole = 'LEAD' | 'CONTRIBUTOR' | 'VIEWER';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
  jobTitle?: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UserDto;
}

export interface WorkspaceDto {
  id: number;
  name: string;
  slug: string;
  description?: string;
  colorHex: string;
  ownerId: number;
  ownerName: string;
  myRole: WorkspaceRole;
  memberCount: number;
  projectCount: number;
  taskCount: number;
  createdAt: string;
}

export interface WorkspaceMemberDto {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  jobTitle?: string;
  avatarUrl?: string;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface ProjectDto {
  id: number;
  workspaceId: number;
  name: string;
  projectKey: string;
  description?: string;
  status: ProjectStatus;
  colorHex: string;
  dueDate?: string;
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
  memberCount: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskDto {
  id: number;
  projectId: number;
  workspaceId: number;
  projectName: string;
  projectKey: string;
  taskKey: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  positionIndex: number;
  dueDate?: string;
  estimatedHours?: number;
  labels?: string;
  assignee?: UserDto;
  reporter: UserDto;
  commentCount: number;
  attachmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommentDto {
  id: number;
  taskId: number;
  author: UserDto;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttachmentDto {
  id: number;
  taskId: number;
  originalName: string;
  contentType: string;
  fileSize: number;
  uploadedBy: UserDto;
  createdAt: string;
}

export interface NotificationDto {
  id: number;
  workspaceId?: number;
  taskId?: number;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLogDto {
  id: number;
  workspaceId: number;
  projectId?: number;
  taskId?: number;
  actor: UserDto;
  action: string;
  entityType: string;
  entityId?: number;
  summary: string;
  createdAt: string;
}

export interface DashboardSummaryDto {
  workspaceCount: number;
  projectCount: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  completionRate: number;
  tasksByStatus: Record<string, number>;
  tasksByPriority: Record<string, number>;
  upcomingTasks: TaskDto[];
  recentActivities: ActivityLogDto[];
}

export interface RealtimeEvent {
  type: string;
  workspaceId?: number;
  projectId?: number;
  taskId?: number;
  summary: string;
  payload?: unknown;
  timestamp: string;
}
