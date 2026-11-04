#!/bin/sh
# Runs every time the container starts.
set -e
# Files the app creates (database, secrets, backups) are readable only by the app.
umask 077

# 1. Keep a copy of the database, so an upgrade can always be undone.
python manage.py backup_before_upgrade
# 2. Bring the database up to date (safe to run every time).
python manage.py migrate --noinput
python manage.py createcachetable
# 3. Demo mode only: fill an empty database with a demo lab (admin / admin).
if [ "${LABFETCH_DEMO_MODE:-false}" = "true" ]; then
  echo "WARNING: demo mode is on. Anyone can sign in as admin / admin."
  python manage.py load_demo_data --admin-login --if-empty
fi

# 4. Start the web server. Hosting platforms set PORT; 8000 otherwise.
exec gunicorn labfetch.wsgi \
  --bind "0.0.0.0:${PORT:-8000}" \
  --workers "${WEB_CONCURRENCY:-2}" \
  --access-logfile - \
  --forwarded-allow-ips "${FORWARDED_ALLOW_IPS:-127.0.0.1}"
