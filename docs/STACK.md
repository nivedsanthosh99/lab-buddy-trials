# Lab Buddy — Tech Stack

## Recommendation

Keep **React + Tailwind** on the front end and **Django** on the back end. It is
a good fit: Django gives you an admin panel, auth, permissions, and migrations
out of the box, and that saves a lot of time for a data-heavy app like this.

## Back end

- **Django + Django REST Framework** (or **Django Ninja** for a lighter, typed API).
- **PostgreSQL** — use JSONB for custom fields per sample type, and full-text search.
- **django-simple-history** or **django-auditlog** for the audit trail.
- **Celery + Redis** for alerts, expiry checks, and bulk imports.
- **django-allauth** for login and later SSO.

## Front end

- **React + TypeScript + Vite + Tailwind**.
- **TanStack Query** for API data, **React Router** for pages.
- **shadcn/ui** components (fits Tailwind well).
- **dnd-kit** for drag-and-drop in the box and freezer editors.
- **Konva** (react-konva) for the label designer canvas.
- **bwip-js** for barcodes; **html5-qrcode** or **ZXing** for phone camera scanning.

## Printing

- PDF sheets: generate on the server (WeasyPrint/ReportLab) or the browser.
- Zebra: send ZPL. Brady/DYMO: use their SDKs.
- Browsers can't reach USB printers directly, so plan a small local print
  agent later (Python or Go) that the web app talks to.

## Alternatives worth knowing

- **Full TypeScript (Next.js + Prisma/Drizzle)**: one language end to end, but
  you rebuild auth, admin, and permissions yourself.
- **Supabase**: fast start with auth and Postgres, but complex lab logic and
  printing get awkward.
- **FastAPI**: faster API, but no built-in admin or ORM migrations story as
  complete as Django's.

Verdict: stick with Django + React. Add TypeScript on the front end and
PostgreSQL from day one.

## Hosting

- Start with Docker Compose (Django, Postgres, Redis, front end).
- Many labs want on-premise installs for data rules, so keep it self-hostable.
