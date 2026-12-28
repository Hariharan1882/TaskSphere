# TaskSphere Android (Capacitor) Setup & Build Guide

TaskSphere uses **Capacitor 7** so the exact same React + TypeScript application runs natively on Android while connecting to the shared Spring Boot + PostgreSQL backend.

## Prerequisites
- Node.js 20+
- Java 21 (JDK)
- Android Studio (with Android SDK API 34+)

## Build Locally

```bash
cd frontend
npm install

# Point to your backend server (use 10.0.2.2 for Android Emulator, or your PC LAN IP / deployed HTTPS URL for real phone)
echo "VITE_API_BASE_URL=http://10.0.2.2:8080/api" > .env
echo "VITE_WS_URL=http://10.0.2.2:8080/ws" >> .env

npm run build
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio: **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.

## Automated Cloud APK Build (No Local Android Studio Required)
Push this repo to GitHub and trigger the included workflow:
`.github/workflows/build-android-apk.yml`

It will compile the frontend, sync Capacitor Android, run `./gradlew assembleDebug`, and upload `tasksphere-debug-apk` as a downloadable artifact.

## Built-in Mobile Features
- Bottom thumb navigation (`Dashboard`, `Projects`, `Tasks`, `Team`, `Alerts`)
- Android hardware back-button handler (`@capacitor/app`)
- Mobile safe-area inset support (`env(safe-area-inset-*)`)
- Touch-friendly quick column status selector on Kanban cards
- Auto-reconnecting STOMP WebSockets when switching between Wi-Fi and mobile data
