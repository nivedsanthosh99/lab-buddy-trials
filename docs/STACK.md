# Lab Buddy — Tech Stack

## Recommendation

**React + Tailwind on the front end, Django on the back end.** Django comes with
login, permissions, an admin panel, and migrations, which an open-source app
needs to be reliable and easy for contributors to understand.

Because this will be self-hosted by labs with little IT help, the stack is
kept small: fewer moving parts means fewer support issues.

## Back end

- **Django + Django REST Framework** (with auto-generated API docs via drf-spectacular).
- **PostgreSQL** as the main database. JSONB for optional custom fields;
  built-in full-text search (no separate search server).
- **django-simple-history** for item history.
- **Background jobs:** skip Celery + Redis in v1. Use a simple scheduled
  management command (or django-q2) for daily low-stock/expiry checks.
- **PDF labels:** generated on the server (ReportLab), so output looks the same
  on every browser and printer.

## Front end

- **React + TypeScript + Vite + Tailwind.**
- **TanStack Query** for API data, **React Router** for pages.
- **shadcn/ui** for accessible components.
- **dnd-kit** for drag-and-drop in the box view.
- **ZXing** (or html5-qrcode) for phone camera scanning.
- The built front end is served by Django, so one container runs the whole app.

## Deployment

- `docker compose up` with two services: app + Postgres.
- Environment variables for settings; a sample `.env` file in the repo.
- Built-in backup command (database dump + uploaded files).

## Alternatives considered

- **Full TypeScript (Next.js + Prisma):** one language, but you'd build auth,
  admin, and permissions yourself.
- **Supabase:** quick start, but harder to self-host as one simple package.
- **FastAPI:** fast and modern, but less built in than Django for this kind of app.

Verdict: Django + React (TypeScript) + PostgreSQL, packaged with Docker Compose.
