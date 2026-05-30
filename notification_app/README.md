# Notification App

This frontend is a React + Vite app for Stage 7 of the notification system assignment.

## Run locally

```bash
cd notification_app
npm install
npm run dev
```

Open the URL shown by Vite, usually `http://localhost:5173`.

## What it does

- Fetches notifications from the provided evaluation API.
- Displays all notifications in a table.
- Shows a top 10 priority inbox.
- Supports filtering by notification type and pagination.

## Files

- `src/App.tsx` — main UI and API integration.
- `src/main.tsx` — React entrypoint.
- `src/styles.css` — page styling.
