# Cloud PostgreSQL Setup Guide (Zero Local Database Needed)

TaskSphere works out of the box with any managed **Cloud PostgreSQL** provider — **Neon**, **Supabase**, **Render**, or **Railway**.

> **Security Rule:** Never paste database passwords or connection strings into frontend code or commit `.env` to GitHub. Always use environment variables or hosting platform secrets.

---

## Option 1: Neon (Recommended — Free Forever Tier, Instant Setup)
1. Go to [neon.tech](https://neon.tech) and sign in with GitHub.
2. Click **Create Project** → name it `tasksphere-db` → select **PostgreSQL 16**.
   - *Sharing an existing Neon cluster with other projects?* Run `CREATE DATABASE tasksphere_db;` so TaskSphere's tables (`users`, `notifications`, `flyway_schema_history`, etc.) stay 100% isolated from your other apps.
3. Copy your **Connection String** (looks like `postgresql://user:pass@ep-xxxx.aws.neon.tech/tasksphere_db?sslmode=require`).
4. Set these backend environment variables:
   ```env
   SPRING_PROFILES_ACTIVE=cloud
   DB_URL=jdbc:postgresql://ep-xxxx.aws.neon.tech/neondb?sslmode=require
   DB_USERNAME=your_neon_user
   DB_PASSWORD=your_neon_password
   JWT_SECRET=<generate with: openssl rand -base64 48>
   CORS_ALLOWED_ORIGINS=https://your-frontend.vercel.app,http://localhost:5173,capacitor://localhost
   APP_SEED_ENABLED=true
   ```
5. Start the Spring Boot backend. **Flyway automatically creates all 10 tables** and seeds the demo workspace on first boot!

---

## Option 2: Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Open **Project Settings → Database → Connection string → URI** (use the **Session Pooler** or direct IPv4 URI).
3. Convert to JDBC format:
   ```env
   SPRING_PROFILES_ACTIVE=cloud
   DB_URL=jdbc:postgresql://aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require
   DB_USERNAME=postgres.<project-ref>
   DB_PASSWORD=your_supabase_password
   ```

---

## Option 3: Render / Railway
1. Create a managed **PostgreSQL** instance in Render or Railway.
2. Copy the **External Database URL**, convert `postgresql://` to `jdbc:postgresql://`, and append `?sslmode=require`.
3. Set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and `SPRING_PROFILES_ACTIVE=cloud` in your backend service environment variables.

---

## Deploying Backend & Frontend (No Laptop Required)
- **Backend (Spring Boot API + WebSockets)**: Deploy `backend/` on **Render** or **Railway** using the included `backend/Dockerfile`.
- **Frontend (React + Vite)**: Deploy `frontend/` on **Vercel** or **Netlify** with:
  ```env
  VITE_API_BASE_URL=https://your-backend-url.onrender.com/api
  VITE_WS_URL=https://your-backend-url.onrender.com/ws
  ```
- **Android APK**: Push to GitHub and trigger `.github/workflows/build-android-apk.yml` (set `API_BASE_URL` and `WS_URL` repo secrets to your live backend URL).
