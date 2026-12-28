# PostgreSQL & pgAdmin Setup Guide for TaskSphere

## Option 1: Using pgAdmin (Local PostgreSQL)

1. Install **PostgreSQL 15+** and **pgAdmin 4** on your laptop.
2. Open pgAdmin and connect to your local PostgreSQL server.
3. Right-click **Databases** -> **Create** -> **Database...**
4. Set **Database** name to: `tasksphere_db`
5. Click **Save**.
6. *(Optional)* Right-click `tasksphere_db` -> **Query Tool** -> open `database/01_schema.sql` and run it.
   - Note: Spring Boot automatically runs **Flyway** migrations (`backend/src/main/resources/db/migration/V1__init_schema.sql`) on startup! If you run `01_schema.sql` manually first, Flyway is configured with `baseline-on-migrate: true` so it will safely work either way.
7. Update your environment variables (or `backend/src/main/resources/application.yml` via env vars):
   ```bash
   DB_URL=jdbc:postgresql://localhost:5432/tasksphere_db
   DB_USERNAME=postgres
   DB_PASSWORD=YOUR_LOCAL_POSTGRES_PASSWORD
   ```

## Option 2: Using Docker Compose (Fastest)

From the root `tasksphere/` folder:
```bash
docker compose up -d postgres pgadmin
```
- PostgreSQL runs on `localhost:5432` (`tasksphere_db`, user `postgres`, pass `postgres`)
- pgAdmin runs on `http://localhost:5050` (login: `admin@tasksphere.local` / `admin`)

## Demo Seed Accounts

When `APP_SEED_ENABLED=true` (enabled by default in local dev), the backend creates sample team accounts and a rich realistic workspace automatically if the database is empty:

| Name | Email | Password | Role |
|---|---|---|---|
| Aarav Mehta | `aarav@tasksphere.io` | `TaskSphere@123` | Workspace Owner |
| Priya Nair | `priya@tasksphere.io` | `TaskSphere@123` | Admin |
| Rohan Verma | `rohan@tasksphere.io` | `TaskSphere@123` | Member |
| Maya Kapoor | `maya@tasksphere.io` | `TaskSphere@123` | Member |

You can also register brand-new accounts on `/register` — all passwords are encrypted with BCrypt!

## Verifying Tables in pgAdmin

After starting the backend, refresh `tasksphere_db -> Schemas -> public -> Tables`. You will see all 10 tables plus `flyway_schema_history`:
- `users`
- `workspaces`
- `workspace_members`
- `projects`
- `project_members`
- `tasks`
- `task_comments`
- `task_attachments`
- `notifications`
- `activity_logs`
