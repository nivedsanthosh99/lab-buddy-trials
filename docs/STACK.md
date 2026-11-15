# Lab Buddy — Tech Stack

## Goal

Labs rarely have IT staff. Lab Buddy should run as **one container with one
data folder**: no separate database server, no queue, no cache, and no Node at
runtime. It should install with one command on a lab PC, or with one click
on a hosting platform.

## The whole system

```
┌──────────────────── one Docker image ────────────────────┐
│  Gunicorn → Django (API + admin + serves the React app)  │
│  WhiteNoise serves the built React files                 │
│  SQLite database + uploaded files  →  /data  (volume)    │
└──────────────────────────────────────────────────────────┘
```

That's it. Backing up the app = copying the `/data` folder.

## Choices

| Part | Choice | Why |
| --- | --- | --- |
| Back end | Django + Django REST Framework | Login, permissions, admin, and migrations built in |
| Front end | React + TypeScript + Vite + Tailwind | Built into static files when the image is built; Django serves them |
| Database | **SQLite by default** (WAL mode), **PostgreSQL optional** via `DATABASE_URL` | SQLite needs no server and easily handles a lab's workload. Bigger setups can switch to Postgres. |
| Static files | WhiteNoise | No Nginx needed |
| App server | Gunicorn | Standard and simple |
| Search | Plain database queries (v1) | Works the same on SQLite and Postgres; fast enough for tens of thousands of items |
| Background jobs | **None in v1** | Low-stock and expiry lists are worked out when the dashboard loads. Optional email digest later. |
| Label PDFs | ReportLab, on the server, + a pure-Python Data Matrix encoder (`ppf-datamatrix`, to confirm) | Same output on every browser and printer. ReportLab's own Data Matrix only makes one fixed 44×44 size, too big for tubes |
| File uploads | Saved under `/data/media` | No cloud storage setup needed |
| Settings | Environment variables, with safe defaults | Works out of the box; only `SECRET_KEY` is auto-generated on first run |

Front-end libraries: TanStack Query, React Router, shadcn/ui, dnd-kit (drag and
drop), `zxing-wasm` (zxing-cpp in WebAssembly: in-app camera scanner for
Data Matrix, QR and 1D codes). The scanner needs HTTPS for camera access; see
[SCANNING.md](SCANNING.md).

## Why SQLite by default

- One file, nothing extra to install or keep running.
- Backups are a file copy; the app can offer a "Download backup" button.
- A lab has a handful of people writing at the same time. SQLite in WAL mode
  handles that easily.
- `DATABASE_URL` switches to Postgres for multi-lab or institute-wide installs,
  or when a host already provides Postgres. CI tests both.

## Ways to install

All of these use the same Docker image, published to GitHub Container Registry.

**1. One command (lab PC, server, or Raspberry Pi 4/5)**

```bash
docker run -d -p 8000:8000 -v labbuddy-data:/data --name labbuddy ghcr.io/<org>/lab-buddy:latest
```

**2. One-click cloud deploy**
- **Railway** template ("Deploy on Railway" button in the README), with a volume mounted at `/data`.
- **Render** blueprint (`render.yaml`) with a persistent disk.
- **Fly.io** (`fly.toml`) with a volume.

**2b. Marketplaces (some pay the creator)**
- Railway template, PikaPods, Elestio (revenue share to the author).
- DigitalOcean and Vultr 1-Click VM images (adds Caddy for HTTPS).
- Details and payouts: see [DISTRIBUTION.md](DISTRIBUTION.md).

**3. Self-hosting app stores** (where a lot of small labs and hobbyists install apps)
- Coolify, CapRover, Unraid, TrueNAS, Umbrel, YunoHost.
- DigitalOcean Marketplace 1-Click later, once there are users.

**4. No Docker (developers)**
- `pip install` + `python manage.py runserver`, with the built front end included.

## First run

1. Open the app → setup screen asks for lab name and admin email/password.
2. Optional: load demo data.
3. Done. No config files to edit.

## Upgrades

- Pull the new image and restart. Migrations run automatically on startup.
- The app copies the SQLite file to `/data/backups/` before migrating.

## Things we are not adding (to keep it simple)

- Redis, Celery, or any separate worker.
- Nginx or a separate web server.
- A separate search engine (Elasticsearch, Meilisearch).
- Cloud storage (S3) as a requirement. It can be an option later.

## Alternatives considered

- **PocketBase / Go single binary:** even simpler to run, but a smaller
  ecosystem and fewer contributors know it.
- **Next.js full-stack:** one language, but auth, admin, and permissions would
  have to be built from scratch, and it usually needs a separate database.
- **Postgres-only:** more robust at scale, but adds a second service for every
  install. Kept as an option instead of the default.
