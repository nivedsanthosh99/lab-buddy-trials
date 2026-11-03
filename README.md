# Lab Buddy

Lab management for bio labs (and beyond): freezer and storage maps, inventory,
and label printing. Open source, one container, one data folder.

## Try it

**With Docker**

```bash
docker build -t lab-buddy .
docker run -d -p 8000:8000 -v labbuddy-data:/data --name labbuddy lab-buddy
```

Open http://localhost:8000, name your lab and create your account. The first
person to open a new install becomes its owner. You'll then set up an authenticator app (Google Authenticator,
Microsoft Authenticator, Aegis, 1Password…), which the lab requires by default.

**Without Docker (for development)**

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py migrate && python manage.py createcachetable
python manage.py load_demo_data      # optional: a demo lab to click around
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
| `APP_URL` | The address people use, e.g. `https://lab.example.org`. Locks the allowed host, turns on secure cookies, HTTPS redirect and HSTS when it starts with `https://`. |
| `LABBUDDY_BEHIND_PROXY` | `true` if a proxy you control (Caddy, a hosting platform) handles HTTPS and sets `X-Forwarded-Proto`. |
| `DATABASE_URL` | Use Postgres instead of the built-in SQLite. |
| `SECRET_KEY`, `FIELD_ENCRYPTION_KEY` | Optional. Created automatically in `/data/secrets` if not set. |
| `LABBUDDY_TIME_ZONE` | The lab's time zone, e.g. `Asia/Kolkata`. Used for dates printed on labels and for "expiring soon". Default `UTC`. |
| `LABBUDDY_SETUP_TOKEN` | Optional. If the install is reachable from the internet before you open it, set this to a secret phrase; the setup screen then asks for it, so nobody else can claim the new lab first. |
| `LABBUDDY_REQUIRE_TWO_FACTOR` | Default for a new lab (`true`). Admins can change it in Lab settings. |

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
