# TaskSphere API Reference

Base URL: `http://localhost:8080/api`
Interactive Swagger UI: `http://localhost:8080/swagger-ui.html`
OpenAPI JSON: `http://localhost:8080/api-docs`

All endpoints except `/api/auth/register`, `/api/auth/login`, and `/api/health` require:
```
Authorization: Bearer <JWT_TOKEN>
```

## Authentication
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register new user account (BCrypt password) |
| `POST` | `/auth/login` | Authenticate & receive JWT token |
| `GET` | `/auth/me` | Fetch current authenticated user |
| `PUT` | `/auth/profile` | Update name, job title, avatar URL |
| `POST` | `/auth/change-password` | Change password with verification |

## Workspaces & Team
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/workspaces` | List workspaces where user is a member |
| `POST` | `/workspaces` | Create workspace (creator becomes OWNER) |
| `GET` | `/workspaces/{id}` | Get workspace details |
| `PUT` | `/workspaces/{id}` | Update workspace (OWNER/ADMIN) |
| `DELETE` | `/workspaces/{id}` | Delete workspace (OWNER only) |
| `GET` | `/workspaces/{id}/members` | List workspace members |
| `POST` | `/workspaces/{id}/members/invite` | Add registered user by email |
| `PATCH` | `/workspaces/{id}/members/{memberId}/role` | Update member role |
| `DELETE` | `/workspaces/{id}/members/{memberId}` | Remove member |
| `GET` | `/workspaces/{id}/activity` | Fetch recent workspace audit log |

## Projects
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/workspaces/{workspaceId}/projects` | List projects with progress % |
| `POST` | `/workspaces/{workspaceId}/projects` | Create project |
| `GET` | `/projects/{projectId}` | Get project details |
| `PUT` | `/projects/{projectId}` | Update project |
| `DELETE` | `/projects/{projectId}` | Delete project (OWNER/ADMIN) |

## Tasks, Kanban, Comments & Attachments
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/workspaces/{workspaceId}/tasks` | List all tasks across workspace |
| `GET` | `/projects/{projectId}/tasks` | Filter tasks (`status`, `priority`, `assigneeId`, `search`) |
| `POST` | `/projects/{projectId}/tasks` | Create task & auto-generate key (e.g. `WEB-7`) |
| `GET` | `/tasks/{taskId}` | Get task details |
| `PUT` | `/tasks/{taskId}` | Update task fields |
| `PATCH` | `/tasks/{taskId}/move` | Persist Kanban column move & order index |
| `DELETE` | `/tasks/{taskId}` | Delete task and associated attachments |
| `GET` / `POST` | `/tasks/{taskId}/comments` | List / add task comment |
| `GET` / `POST` | `/tasks/{taskId}/attachments` | List / upload multipart file attachment |
| `GET` | `/attachments/{attachmentId}/download` | Authorized file download |
| `DELETE` | `/attachments/{attachmentId}` | Delete attachment |
| `GET` | `/tasks/{taskId}/activity` | Task audit history |

## Dashboard & Notifications
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard/summary?workspaceId=` | Aggregated KPI metrics, chart distributions, upcoming tasks, activity |
| `GET` | `/notifications` | Fetch latest 50 notifications |
| `GET` | `/notifications/unread-count` | Fetch unread count badge |
| `PATCH` | `/notifications/{id}/read` | Mark single notification read |
| `POST` | `/notifications/read-all` | Mark all notifications read |

## WebSocket (STOMP over SockJS)
Endpoint: `/ws`
- `/topic/projects/{projectId}` — Live task creation, moves, updates, comments, attachments
- `/topic/workspaces/{workspaceId}` — Workspace-level events
- `/topic/users/{userId}/notifications` — Instant user notifications
