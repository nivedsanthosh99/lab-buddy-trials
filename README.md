# LabFetch

Lab management for bio labs (and beyond): freezer and storage maps, inventory,
and label printing. Open source, one container, one data folder.

## Try it

**With Docker**

```bash
docker build -t labfetch .
docker run -d -p 8000:8000 -v labfetch-data:/data --name labfetch labfetch
```

Open http://localhost:8000 and sign in as **admin** / **admin** (demo mode, below).

With demo mode off (`-e LABFETCH_DEMO_MODE=false`), the first person to open a
new install names the lab and becomes its owner, then sets up an authenticator
app (Google Authenticator, Microsoft Authenticator, Aegis, 1Password…).

**Demo mode — currently ON by default**

For now, every install starts in demo mode, so a fresh deploy needs no setup.
An empty install fills itself with a demo lab (freezers, boxes, about 60 items,
a few colleagues and groups) and you sign in as **admin** with password
**admin**, without an authenticator app. Every page shows a warning bar.
Anyone who can reach the app can sign in, so use demo mode only to try
LabFetch, never for real data. On Render without a disk, the demo lab is
rebuilt on every deploy.

**Before real use**, set `LABFETCH_DEMO_MODE=false` and start from an empty
database. The first person to open it then creates the lab and becomes its owner.

**Without Docker (for development)**

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py migrate && python manage.py createcachetable
python manage.py load_demo_data --admin-login   # optional: demo lab, sign in as admin / admin
python manage.py runserver
```

```bash
cd frontend
npm ci
npm run dev                          # http://localhost:5173, passes /api to Django
```

Run the checks: `python -m pytest` and `ruff check .` in `backend/`, and
`npm run build` in `frontend/`.

## Settings

Everything works without configuration. For a real install, set:

| Variable | What it does |
| --- | --- |
| `APP_URL` | The address people use, e.g. `https://lab.example.org`. Locks the allowed host, turns on secure cookies, HTTPS redirect and HSTS when it starts with `https://`, and is the address printed in label QR codes. **On Render it's set automatically** from Render's own `RENDER_EXTERNAL_URL`; set it yourself everywhere else. Without it, any hostname is accepted. |
| `LABFETCH_BEHIND_PROXY` | `true` if a proxy you control (Caddy, a hosting platform) handles HTTPS and sets `X-Forwarded-Proto`. On by default on Render. |
| `DATABASE_URL` | Use Postgres instead of the built-in SQLite. |
| `SECRET_KEY`, `FIELD_ENCRYPTION_KEY` | Optional. Created automatically in `/data/secrets` if not set. |
| `LABFETCH_TIME_ZONE` | The lab's time zone, e.g. `Asia/Kolkata`. Used for dates printed on labels and for "expiring soon". Default `UTC`. |
| `LABFETCH_DEMO_MODE` | **On by default for now.** Fills an empty install with a demo lab and an `admin` / `admin` login (no authenticator app). Set to `false` for real use: the `admin` / `admin` login is then refused. To keep a lab that started as a demo, run `python manage.py claim_demo_lab --email you@your-lab.org` first; it sets a real login and requires the authenticator app again. |
| `LABFETCH_SETUP_TOKEN` | Optional. If the install is reachable from the internet before you open it, set this to a secret phrase; the setup screen then asks for it, so nobody else can claim the new lab first. |
| `LABFETCH_REQUIRE_TWO_FACTOR` | Default for a new lab (`true`). Admins can change it in Lab settings. |

## Backups

- **Download:** Import & export → Full backup (admins).
- **Automatic:** the container copies the database to `/data/backups` before every start.
- **Restore:** stop the app, then `python manage.py restore_backup <file>`.

## Docs

- [What v1 includes](docs/V1.md), plus security notes
- [Feature plan](docs/FEATURES.md)
- [Tech stack](docs/STACK.md)
- [Distribution & marketplaces](docs/DISTRIBUTION.md)
- [Review of the design blueprint & UX spec](docs/SPEC-REVIEW.md)
- [Users, groups & permissions](docs/PERMISSIONS.md)
- [Branding: 20 directions for LabFetch](docs/branding/README.md) ([visual gallery](docs/branding/gallery.html))
- [Design system: Nitrile Comfort](design-system/README.md) (tokens, logo files, [specimen](design-system/preview.html))
