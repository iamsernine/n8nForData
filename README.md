# DataFlow Studio

Visual Machine Learning workflow builder — drag-and-drop pipelines powered by scikit-learn.

## Run with Docker Compose (recommended)

**Requirements:** Docker Desktop 4.x+ with Compose v2 (BuildKit enabled by default)

```bash
# Optional: copy env for JWT override
cp .env.example .env

# First time only — lockfile speeds up web image build (or commit apps/web/package-lock.json)
cd apps/web && npm install && cd ../..

# Build and start the full stack (web npm step may take 2–5 min first time)
docker compose build web
docker compose up -d

# Watch logs
docker compose logs -f
```

| Service | URL |
|---------|-----|
| **Web** | http://127.0.0.1:3000 |
| **API docs** | http://127.0.0.1:8000/docs |
| **API health** | http://127.0.0.1:8000/health |

> **Windows + Docker Desktop:** If `localhost` shows *connection reset*, use **`127.0.0.1`** instead of `localhost` (WSL `wslrelay` can hijack IPv6 `::1`).
| **MinIO console** | http://localhost:9001 (user `dataflow` / pass `dataflowsecret`) |

### Stack services

| Container | Role |
|-----------|------|
| `dataflow-postgres` | Metadata database |
| `dataflow-redis` | Job queue (ARQ) |
| `dataflow-minio` | Artifact storage (S3 API) |
| `dataflow-minio-init` | Creates `dataflow-artifacts` bucket (one-shot) |
| `dataflow-api` | FastAPI — migrations on startup |
| `dataflow-worker` | ARQ — ML workflow execution |
| `dataflow-web` | Next.js dev server (hot reload) |

### Makefile shortcuts

```bash
make up          # start detached
make build       # rebuild images
make logs        # follow logs
make migrate     # alembic upgrade in api container
make down        # stop
make clean       # stop + remove volumes
make prod        # production compose (no bind mounts)
```

### Production compose

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

## Repository layout

```
apps/web/          Next.js + React Flow
apps/api/          FastAPI + engine + nodes
packages/shared/   node-catalog.v1.json
docker/            entrypoint scripts
architecture/      Mermaid diagrams
```

## Architecture

- [architecture/system.mmd](./architecture/system.mmd) — runtime diagram
- [architecture/repo-structure.mmd](./architecture/repo-structure.mmd) — monorepo map

## License

Apache License 2.0
