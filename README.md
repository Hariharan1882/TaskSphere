# TaskSphere — Real-Time Team Collaboration & Task Management Platform

[![Java 21](https://img.shields.io/badge/Java-21-0f766e?style=flat-square&logo=openjdk&logoColor=white)](https://adoptium.net)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4.3-0d9488?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React 18](https://img.shields.io/badge/React-18-0284c7?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-0284c7?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-1e40af?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Capacitor](https://img.shields.io/badge/Capacitor-7_Android-119eff?style=flat-square&logo=capacitor&logoColor=white)](https://capacitorjs.com)
[![WebSockets](https://img.shields.io/badge/WebSockets-STOMP%2FSockJS-059669?style=flat-square)](https://spring.io/guides/gs/messaging-stomp-websocket)

**TaskSphere** is a production-ready, full-stack team productivity platform built with **React + Vite + TypeScript + Tailwind CSS**, **Java 21 + Spring Boot 3.4**, **Neon Cloud PostgreSQL + Flyway**, **STOMP WebSockets**, and **Capacitor 7 Android**.

Both the web application and Android APK connect to the **same REST API, WebSocket broker, and isolated Neon Cloud PostgreSQL database (`tasksphere_db`)**.

### Live Cloud Deployment
- **Backend API Health:** https://tasksphere-backend-9hou.onrender.com/api/health
- **Interactive Swagger Docs:** https://tasksphere-backend-9hou.onrender.com/swagger-ui.html
- **Cloud Database:** Neon PostgreSQL 16 (Singapore `ap-southeast-1`, isolated `tasksphere_db` — no 30-day expiry)
- **Demo Login:** `aarav@tasksphere.io` / `TaskSphere@123` *(or register your own account)*
- **Android APK:** Download from **Actions → Build TaskSphere Android APK → Artifacts → `tasksphere-debug-apk`** (pre-connected to the live cloud backend, plus an in-app **Configure Backend Server URL** switcher)

---

## Live Application Screenshots

### Sign In (Executive Split-Screen Auth)
![TaskSphere Login](docs/screenshots/01_login.png)

### Analytics Dashboard — Light & Dark Modes
| Light Mode | Dark Mode |
| :---: | :---: |
| ![Dashboard Light](docs/screenshots/02_dashboard_light.png) | ![Dashboard Dark](docs/screenshots/07_dashboard_dark.png) |

### Real-Time Kanban Board — Light & Dark Modes
| Light Mode | Dark Mode |
| :---: | :---: |
| ![Kanban Light](docs/screenshots/04_kanban_board.png) | ![Kanban Dark](docs/screenshots/06_kanban_dark.png) |

### Projects, Task Details & Team Management
| Projects Overview | Task Detail Modal (Comments, Files, History) |
| :---: | :---: |
| ![Projects](docs/screenshots/03_projects.png) | ![Task Detail Modal](docs/screenshots/05_task_detail_modal.png) |

| Team RBAC Management | Mobile Android Layout |
| :---: | :---: |
| ![Team](docs/screenshots/08_team.png) | ![Mobile Kanban](docs/screenshots/09_mobile_kanban.png) |

---

## Separate Modular Packages

```text
TaskSphere/
├── backend/                  # Spring Boot 3.4 API (Java 21, Maven, JPA, Security, JWT, WebSocket, Flyway)
│   ├── src/main/java/com/tasksphere/
│   │   ├── config/           # SecurityConfig, OpenApiConfig, DataSeeder
│   │   ├── controller/       # REST endpoints (Auth, Workspaces, Projects, Tasks, Dashboard)
│   │   ├── dto/              # Immutable Java 21 Request & Response record DTOs
│   │   ├── entity/           # 10 normalized JPA entities + enums
│   │   ├── exception/        # GlobalExceptionHandler with structured JSON errors
│   │   ├── repository/       # Spring Data JPA repositories + Specifications
│   │   ├── security/         # JwtService, JwtAuthFilter, CustomUserDetailsService
│   │   ├── service/          # Transactional business logic + RBAC enforcement
│   │   └── websocket/        # STOMP config & RealtimePublisher
│   ├── src/main/resources/
│   │   ├── application.yml         # Local / Docker PostgreSQL config
│   │   ├── application-cloud.yml   # Cloud PostgreSQL profile (Neon/Supabase/Render/Railway)
│   │   └── db/migration/           # Flyway V1__init_schema.sql
│   └── src/test/                   # End-to-end Spring Boot integration tests
├── frontend/                 # React 18 + Vite 6 + TypeScript + Tailwind CSS + Capacitor 7
│   ├── src/
│   │   ├── components/       # Reusable UI, layout, modals, skeletons, error boundary
│   │   ├── context/          # Theme, Auth, and Workspace real-time contexts
│   │   ├── pages/            # Login, Register, Dashboard, Projects, Kanban Board, Tasks, Team, Alerts, Settings
│   │   ├── services/         # Centralized Axios API client & STOMP WebSocket manager
│   │   ├── routes/           # Protected route guard
│   │   └── utils/            # Badges, date helpers, avatar hashing, CSV export
│   └── capacitor.config.ts   # Android app configuration (com.tasksphere.app)
├── database/                 # PostgreSQL schema SQL, pgAdmin & Cloud Postgres setup guides
├── mobile/                   # Capacitor Android setup & APK build guide
├── docs/                     # REST/WebSocket API reference & live UI screenshots
├── .github/workflows/        # Automated GitHub Actions Android APK builder
├── docker-compose.yml        # Full stack + PostgreSQL 16 + pgAdmin 4
└── .env.example              # Safe environment variable template (no secrets committed)
```

---

## Key Features

- **Authentication & Security**: BCrypt password hashing, stateless JWT access tokens, workspace-scoped RBAC (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`), protected routes, profile management, and password change.
- **Workspaces & Teams**: Multi-workspace switcher, email invitations, role enforcement, and strict data isolation between workspaces.
- **Projects & Progress**: Unique project keys (`WEB`, `MOB`), accent colors, due dates, and auto-calculated completion percentages.
- **Real-Time Kanban Board**: Drag-and-drop cards across `To Do`, `In Progress`, `In Review`, and `Done` with optimistic updates, PostgreSQL persistence, and live STOMP WebSocket broadcast. Includes list-view toggle, search/priority/assignee filters, CSV export, and a touch-friendly quick status switcher on mobile.
- **Task Collaboration**: Inline editing, threaded comments, secure multipart file attachments (extension blocking & path-traversal protection), and complete activity audit logs.
- **Notifications**: Real-time WebSocket bell alerts, unread badge counter, mark-read and mark-all-read.
- **Executive Dashboard**: KPI summary cards, Recharts Bar & Donut visualizations, upcoming deliverables, and live activity feed.
- **Light & Dark Theme**: Clean Slate + Teal design system with persisted mode toggle.
- **Android Mobile App**: Capacitor 7 integration with native Kanban column tab pills (`To Do`, `In Progress`, `In Review`, `Done`), floating quick-add `+` button (FAB), pill-highlighted bottom navigation bar, direct Settings access, live sync dot, in-app **Backend Server URL** configurator with Test Connection, 90s cold-start handling (`"Waking up cloud server..."`), hardware back-button handling, safe-area insets, and automated APK builds via GitHub Actions.

---

## Cloud PostgreSQL Setup (No Local Database Required)

TaskSphere ships with a dedicated **`cloud`** Spring Boot profile ([`application-cloud.yml`](backend/src/main/resources/application-cloud.yml)) ready for **Neon**, **Supabase**, **Render**, or **Railway**.

Full step-by-step instructions: [`database/CLOUD_POSTGRES_GUIDE.md`](database/CLOUD_POSTGRES_GUIDE.md)

```env
SPRING_PROFILES_ACTIVE=cloud
DB_URL=jdbc:postgresql://<your-cloud-host>/<db-name>?sslmode=require
DB_USERNAME=<your-db-user>
DB_PASSWORD=<your-db-password>
JWT_SECRET=<generate with: openssl rand -base64 48>
CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com,http://localhost:5173,capacitor://localhost
APP_SEED_ENABLED=true
```

> Flyway automatically creates all 10 tables (`users`, `workspaces`, `workspace_members`, `projects`, `project_members`, `tasks`, `task_comments`, `task_attachments`, `notifications`, `activity_logs`) and seeds the demo workspace on startup!

---

## Local Quick Start

### Option 1: Docker Compose (One Command)
```bash
docker compose up --build
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080/api`
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **pgAdmin 4**: `http://localhost:5050` (`admin@tasksphere.local` / `admin`)

### Option 2: Manual Run
```bash
# 1. Backend
cd backend
export DB_URL=jdbc:postgresql://localhost:5432/tasksphere_db
export DB_USERNAME=postgres
export DB_PASSWORD=YOUR_PASSWORD
mvn spring-boot:run

# 2. Frontend
cd frontend
npm install
npm run dev
```

### Demo Login Credentials (Auto-seeded when DB is empty)
| Name | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| Aarav Mehta | `aarav@tasksphere.io` | `TaskSphere@123` | Workspace Owner |
| Priya Nair | `priya@tasksphere.io` | `TaskSphere@123` | Admin |
| Rohan Verma | `rohan@tasksphere.io` | `TaskSphere@123` | Member |
| Maya Kapoor | `maya@tasksphere.io` | `TaskSphere@123` | Member |

---

## Automated Android APK Build

Push changes to GitHub or trigger **Actions → Build TaskSphere Android APK** (`.github/workflows/build-android-apk.yml`). Set optional repository secrets `API_BASE_URL` and `WS_URL` to point the APK directly to your live cloud backend.

See [`mobile/ANDROID_SETUP_GUIDE.md`](mobile/ANDROID_SETUP_GUIDE.md) for local Android Studio instructions.

---

## Database Schema & API Documentation

- **PostgreSQL Schema (Flyway)**: [`backend/src/main/resources/db/migration/V1__init_schema.sql`](backend/src/main/resources/db/migration/V1__init_schema.sql)
- **REST & WebSocket Reference**: [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)
- **pgAdmin Setup Guide**: [`database/DATABASE_SETUP_GUIDE.md`](database/DATABASE_SETUP_GUIDE.md)
- **Cloud PostgreSQL Guide**: [`database/CLOUD_POSTGRES_GUIDE.md`](database/CLOUD_POSTGRES_GUIDE.md)

---

## Verification & Tests

- **Backend Integration Tests** (`mvn test`): `BUILD SUCCESS` — verifies registration, duplicate email rejection, BCrypt login, JWT validation, 401/403 workspace isolation, member invites, project/task creation, unread notifications, Kanban moves, comments, filtering, and dashboard aggregation.
- **PostgreSQL 16 + Flyway**: Verified live against `postgres:16-alpine` — all 10 tables + `flyway_schema_history` migrated and seeded cleanly.
- **Frontend Production Build** (`npm run build`): Zero TypeScript or Vite bundling errors.
- **UI Verification**: All 9 desktop & mobile screens verified live via headless Chromium.
