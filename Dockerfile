# Lab Buddy: one image, one data folder (/data).
#
#   docker build -t lab-buddy .
#   docker run -d -p 8000:8000 -v labbuddy-data:/data --name labbuddy lab-buddy
#   docker logs labbuddy        # shows the one-time setup code

# --- Step 1: build the React app into static files -------------------------
FROM node:22.21.1-alpine AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# --- Step 2: the Python app that serves the API and the built files ---------
FROM python:3.13.9-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    LABBUDDY_DATA_DIR=/data \
    LABBUDDY_FRONTEND_DIR=/app/frontend

# The app runs as an ordinary user, never as root.
RUN useradd --create-home --uid 10001 labbuddy

WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install -r requirements.txt

COPY backend/ ./
COPY --from=frontend /build/dist /app/frontend
RUN mkdir -p /data static_collected && chown -R labbuddy:labbuddy /data static_collected

USER labbuddy
VOLUME /data
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/health')"
ENTRYPOINT ["/app/backend/docker-entrypoint.sh"]
