# Vedic Mathematics National Level Online Competition 2027

Full-stack competition management portal (Admin Back-End Dashboard + Student Competition Portal) built with React, Tailwind CSS, Express, and SQLite (`node:sqlite`).

## Features

### Admin Back-End
- **Admin Login**: JWT-authenticated sign-in (`admin` / `admin123` by default, configurable via `ADMIN_USERNAME` and `ADMIN_PASSWORD`).
- **Settings & Access Control**: Switch between **Practice Mode** and **Final Mode**, set session time limit, window duration (days), default Final Mode max chances (1–5), access start/end date & time, and upload a custom competition logo (or use the ornate crimson & gold SVG badge).
- **Custom Categories**: Create, rename (with automatic cascade across students, question papers, and attendance), and delete categories.
- **Question Papers**: Upload PDF question papers (or auto-generate a styled sample PDF when optional PDF is omitted), set Practice or Final mode, activate the single active Final paper per category, preview PDFs inline, and delete papers.
- **Students Database**: Search by name/roll, filter by category, download Excel import template, import students from Excel/CSV, add/edit/delete/clear students, configure per-student custom start/end access overrides, preview allotted papers, and manage Final Mode chances (`0 / 1`, `Max 1–5`, `+1`, `Grant 5`).
- **Attendance Records**: Automatic logging when students start, complete, exit, or time out of sessions, plus one-click Excel export.

### Student Portal
- Roll number login (`VM2027-001` seeded by default) with global & per-student access window enforcement.
- Practice Mode (all category practice papers, unlimited attempts) & Final Mode (single active paper, enforced 1–5 chance limit).
- Built-in timed PDF exam viewer with live countdown and automatic attendance recording.

## Running Locally

```bash
# Install dependencies
npm run install:all

# Start backend API (port 4010)
npm run start:backend

# Start frontend dev server (port 5173) in another terminal
npm run dev:frontend
```

For production single-server deployment:
```bash
npm run build
npm run start:backend
```
Then open `http://localhost:4010`.

