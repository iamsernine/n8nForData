# DataFlow Studio V1 — Implementation Blueprint

**Document Type:** Technical Architecture & Build Plan  
**Scope:** Version 1 only — Visual Scikit-Learn Studio (production-ready)  
**Stack:** Next.js · React Flow · FastAPI · PostgreSQL · scikit-learn  
**Target:** First public release (v1.0.0)  
**Estimated Duration:** 18 weeks (90 working days) · 1–2 developers  
**Companion:** [DATAFLOW_STUDIO_CAHIER_DES_CHARGES.md](./DATAFLOW_STUDIO_CAHIER_DES_CHARGES.md) (long-term vision)

---

## Table of Contents

1. [Complete Software Architecture](#1-complete-software-architecture)
2. [Folder Structure](#2-folder-structure)
3. [Database Schema](#3-database-schema)
4. [API Endpoints](#4-api-endpoints)
5. [Node Execution Engine Design](#5-node-execution-engine-design)
6. [Workflow Storage Format](#6-workflow-storage-format)
7. [Frontend Architecture](#7-frontend-architecture)
8. [Backend Architecture](#8-backend-architecture)
9. [Authentication System](#9-authentication-system)
10. [State Management](#10-state-management)
11. [Error Handling Strategy](#11-error-handling-strategy)
12. [Execution Lifecycle](#12-execution-lifecycle)
13. [MVP Scope](#13-mvp-scope)
14. [Development Phases](#14-development-phases)
15. [Sprint Planning](#15-sprint-planning)
16. [Milestones](#16-milestones)
17. [Technical Risks](#17-technical-risks)
18. [Testing Strategy](#18-testing-strategy)
19. [Implementation Roadmap — Day 1 to Public Release](#19-implementation-roadmap--day-1-to-public-release)

---

## 1. Complete Software Architecture

### 1.1 Architectural Goals (V1)

| Goal | Decision |
|------|----------|
| Ship fast, stay maintainable | Modular monolith (single repo, clear Python/TS boundaries) |
| Production-ready execution | Async job queue (ARQ + Redis), not blocking HTTP |
| Reproducible ML runs | Frozen workflow version + parameter snapshot per execution |
| Typed pipelines | Port-level type checking before run |
| Self-hosted first | Docker Compose; no cloud dependency |

### 1.2 C4 — System Context

```
┌─────────────┐         HTTPS          ┌──────────────────────────────────┐
│   Browser   │ ◄────────────────────► │  DataFlow Studio (self-hosted)   │
│  (Student)  │   Web UI + REST API    │  Next.js + FastAPI + PostgreSQL  │
└─────────────┘                        └──────────────────────────────────┘
                                                    │
                                                    ▼
                                        ┌──────────────────────┐
                                        │  Local/S3 artifacts  │
                                        │  (datasets, models)  │
                                        └──────────────────────┘
```

### 1.3 C4 — Container Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              docker-compose                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐   ┌─────────────┐   ┌──────────────┐   ┌─────────────────┐ │
│  │   web       │   │   api       │   │   worker     │   │  postgres       │ │
│  │  Next.js    │   │  FastAPI    │   │  ARQ worker  │   │  15             │ │
│  │  :3000      │   │  :8000      │   │  (Python)    │   │  :5432          │ │
│  └──────┬──────┘   └──────┬──────┘   └──────┬───────┘   └─────────────────┘ │
│         │                 │                  │                               │
│         │    REST/WS       │    enqueue       │                               │
│         └────────────────►│◄─────────────────┘                               │
│                           │                                                  │
│                    ┌──────▼──────┐   ┌─────────────┐   ┌─────────────────┐  │
│                    │    redis     │   │   minio     │   │  (optional)     │  │
│                    │   :6379      │   │   :9000     │   │  mailhog dev    │  │
│                    └─────────────┘   └─────────────┘   └─────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1.4 Request Flow — Execute Workflow

```
User clicks "Run"
       │
       ▼
┌──────────────┐     POST /executions      ┌──────────────┐
│   Next.js    │ ────────────────────────► │   FastAPI    │
│   Canvas     │                           │  validate +  │
└──────────────┘                           │  compile DAG │
       ▲                                   └──────┬───────┘
       │ WS /executions/{id}/stream                 │ enqueue
       │                                          ▼
       │                                   ┌──────────────┐
       │                                   │    Redis     │
       │                                   └──────┬───────┘
       │                                          │
       │                                          ▼
       │                                   ┌──────────────┐
       │                                   │ ARQ Worker   │
       │                                   │ topological  │
       │                                   │ node execute │
       │                                   └──────┬───────┘
       │                                          │
       │         status events                    ▼
       └──────────────────────────────────  PostgreSQL + MinIO
```

### 1.5 Layered Architecture

| Layer | Responsibility | Technology |
|-------|----------------|------------|
| **Presentation** | Canvas, forms, previews, auth UI | Next.js 14 App Router, React Flow, Tailwind |
| **API** | REST, WebSocket, auth, validation | FastAPI, Pydantic v2 |
| **Application** | Workflow CRUD, compile, schedule runs | Python services |
| **Domain** | Node registry, port types, DAG rules | Python `engine/` package |
| **Infrastructure** | DB, queue, blob store | SQLAlchemy 2, ARQ, MinIO (S3 API) |

### 1.6 V1 Boundaries (Explicit Non-Goals)

- No Spark, Kafka, databases as sources (V2)
- No model deployment / MLOps registry (V4)
- No multi-tenant cloud SaaS billing
- No real-time collaborative editing (single editor lock optional post-MVP)
- No custom Python script nodes (V2)

---

## 2. Folder Structure

### 2.1 Monorepo Layout

```
dataflow-studio/
├── README.md
├── LICENSE                          # Apache-2.0
├── docker-compose.yml
├── docker-compose.dev.yml
├── .env.example
├── Makefile                         # dev shortcuts
│
├── apps/
│   ├── web/                         # Next.js frontend
│   │   ├── package.json
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   ├── public/
│   │   └── src/
│   │       ├── app/                 # App Router pages
│   │       │   ├── layout.tsx
│   │       │   ├── page.tsx         # marketing / redirect
│   │       │   ├── (auth)/
│   │       │   │   ├── login/page.tsx
│   │       │   │   └── register/page.tsx
│   │       │   └── (dashboard)/
│   │       │       ├── layout.tsx
│   │       │       ├── projects/page.tsx
│   │       │       └── workflows/
│   │       │           ├── page.tsx
│   │       │           ├── new/page.tsx
│   │       │           └── [id]/
│   │       │               ├── page.tsx      # canvas editor
│   │       │               ├── runs/page.tsx
│   │       │               └── settings/page.tsx
│   │       ├── components/
│   │       │   ├── ui/              # shadcn primitives
│   │       │   ├── canvas/
│   │       │   ├── nodes/           # React Flow node components
│   │       │   ├── parameters/      # dynamic forms
│   │       │   └── execution/
│   │       ├── features/
│   │       │   ├── auth/
│   │       │   ├── workflows/
│   │       │   ├── canvas/
│   │       │   └── executions/
│   │       ├── hooks/
│   │       ├── lib/
│   │       │   ├── api-client.ts
│   │       │   └── utils.ts
│   │       ├── stores/
│   │       │   ├── canvas-store.ts
│   │       │   └── auth-store.ts
│   │       └── types/
│   │           ├── workflow.ts
│   │           ├── nodes.ts
│   │           └── api.ts
│   │
│   └── api/                         # FastAPI backend
│       ├── pyproject.toml
│       ├── alembic.ini
│       ├── alembic/
│       │   └── versions/
│       └── app/
│           ├── main.py
│           ├── config.py
│           ├── dependencies.py
│           ├── api/
│           │   ├── router.py
│           │   └── v1/
│           │       ├── auth.py
│           │       ├── projects.py
│           │       ├── workflows.py
│           │       ├── executions.py
│           │       ├── artifacts.py
│           │       ├── nodes.py
│           │       └── uploads.py
│           ├── core/
│           │   ├── security.py
│           │   ├── exceptions.py
│           │   └── logging.py
│           ├── db/
│           │   ├── session.py
│           │   └── base.py
│           ├── models/              # SQLAlchemy ORM
│           │   ├── user.py
│           │   ├── project.py
│           │   ├── workflow.py
│           │   └── execution.py
│           ├── schemas/             # Pydantic
│           │   ├── auth.py
│           │   ├── workflow.py
│           │   └── execution.py
│           ├── services/
│           │   ├── auth_service.py
│           │   ├── workflow_service.py
│           │   ├── execution_service.py
│           │   └── artifact_service.py
│           ├── engine/              # execution engine
│           │   ├── compiler.py
│           │   ├── executor.py
│           │   ├── context.py
│           │   ├── artifacts.py
│           │   ├── ports.py
│           │   └── registry.py
│           ├── nodes/               # built-in node implementations
│           │   ├── base.py
│           │   ├── data/
│           │   │   ├── csv_loader.py
│           │   │   └── excel_loader.py
│           │   ├── cleaning/
│           │   ├── transform/
│           │   ├── ml/
│           │   ├── eval/
│           │   └── viz/
│           ├── workers/
│           │   ├── settings.py
│           │   └── tasks.py
│           └── ws/
│               └── execution_hub.py
│
├── packages/
│   └── shared/                      # optional: shared JSON schemas
│       └── node-catalog.v1.json
│
├── scripts/
│   ├── seed_demo_workflow.py
│   └── generate_openapi_client.sh
│
├── docs/
│   ├── DATAFLOW_STUDIO_CAHIER_DES_CHARGES.md
│   ├── DATAFLOW_STUDIO_V1_IMPLEMENTATION_BLUEPRINT.md
│   ├── api/                         # exported OpenAPI
│   └── tutorials/
│
└── .github/
    └── workflows/
        ├── ci-api.yml
        ├── ci-web.yml
        └── release.yml
```

### 2.2 Naming Conventions

| Item | Convention | Example |
|------|------------|---------|
| Node type ID | `{category}.{name}` snake_case | `ml.random_forest_classifier` |
| API routes | kebab-case plural | `/api/v1/workflows` |
| DB tables | snake_case plural | `workflow_versions` |
| React components | PascalCase | `RandomForestNode.tsx` |
| Env vars | `DATAFLOW_*` prefix | `DATAFLOW_DATABASE_URL` |

---

## 3. Database Schema

### 3.1 ER Diagram

```
users ──────< projects ──────< workflows ──────< workflow_versions
  │                │                  │
  │                │                  └──────< executions ──────< node_executions
  │                │                                      │
  └────────────────┴──────────────────────────────────────┴──────< artifacts
                                                              │
                                                         execution_logs
```

### 3.2 SQL Migration (Initial — V1)

```sql
-- extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- users
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    display_name    VARCHAR(100) NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- projects (workspace-lite for V1)
CREATE TABLE projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(120) NOT NULL,
    description     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_projects_owner ON projects(owner_id);

-- workflows
CREATE TABLE workflows (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id          UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name                VARCHAR(120) NOT NULL,
    description         TEXT,
    status              VARCHAR(20) NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'published', 'archived')),
    current_version_id  UUID,  -- FK added after workflow_versions exists
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_workflows_project ON workflows(project_id);

-- immutable versions (every save creates new row)
CREATE TABLE workflow_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id     UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    version_number  INTEGER NOT NULL,
    graph           JSONB NOT NULL,
    graph_checksum  CHAR(64) NOT NULL,
    commit_message  VARCHAR(255),
    created_by      UUID NOT NULL REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (workflow_id, version_number)
);
CREATE INDEX idx_wv_workflow ON workflow_versions(workflow_id, version_number DESC);

ALTER TABLE workflows
    ADD CONSTRAINT fk_workflows_current_version
    FOREIGN KEY (current_version_id) REFERENCES workflow_versions(id);

-- executions
CREATE TABLE executions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id         UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    workflow_version_id UUID NOT NULL REFERENCES workflow_versions(id),
    status              VARCHAR(20) NOT NULL DEFAULT 'queued'
                        CHECK (status IN ('queued','running','success','failed','cancelled')),
    trigger             VARCHAR(20) NOT NULL DEFAULT 'manual',
    error_summary       TEXT,
    environment         JSONB NOT NULL DEFAULT '{}',
    started_at          TIMESTAMPTZ,
    finished_at         TIMESTAMPTZ,
    created_by          UUID NOT NULL REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_executions_workflow ON executions(workflow_id, created_at DESC);
CREATE INDEX idx_executions_status ON executions(status) WHERE status IN ('queued','running');

-- per-node runs
CREATE TABLE node_executions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id    UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    node_id         VARCHAR(64) NOT NULL,
    node_type       VARCHAR(80) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','ready','running','success','failed','skipped')),
    layer_index     INTEGER NOT NULL DEFAULT 0,
    parameters      JSONB NOT NULL DEFAULT '{}',
    error_detail    JSONB,
    started_at      TIMESTAMPTZ,
    finished_at     TIMESTAMPTZ,
    duration_ms     INTEGER,
    UNIQUE (execution_id, node_id)
);
CREATE INDEX idx_node_exec_execution ON node_executions(execution_id);

-- artifacts (datasets, models, plots, metrics JSON)
CREATE TABLE artifacts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id    UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    node_execution_id UUID REFERENCES node_executions(id) ON DELETE SET NULL,
    port_name       VARCHAR(64) NOT NULL,
    kind            VARCHAR(32) NOT NULL
                    CHECK (kind IN ('dataset','model','metrics','plot','report','split')),
    mime_type       VARCHAR(100) NOT NULL,
    storage_key     VARCHAR(512) NOT NULL,
    size_bytes      BIGINT NOT NULL DEFAULT 0,
    schema_json     JSONB,
    metadata_json   JSONB NOT NULL DEFAULT '{}',
    checksum        CHAR(64),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_artifacts_execution ON artifacts(execution_id);

-- node input/output links (which artifact fed which node)
CREATE TABLE artifact_links (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    node_execution_id   UUID NOT NULL REFERENCES node_executions(id) ON DELETE CASCADE,
    direction           VARCHAR(10) NOT NULL CHECK (direction IN ('input','output')),
    port_name           VARCHAR(64) NOT NULL,
    artifact_id         UUID NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE
);

-- structured logs
CREATE TABLE execution_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id    UUID NOT NULL REFERENCES executions(id) ON DELETE CASCADE,
    node_id         VARCHAR(64),
    level           VARCHAR(10) NOT NULL DEFAULT 'info',
    message         TEXT NOT NULL,
    context         JSONB NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_logs_execution ON execution_logs(execution_id, created_at);

-- uploaded files (CSV/Excel before wired into graph)
CREATE TABLE uploads (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    uploaded_by     UUID NOT NULL REFERENCES users(id),
    filename        VARCHAR(255) NOT NULL,
    storage_key     VARCHAR(512) NOT NULL,
    mime_type       VARCHAR(100) NOT NULL,
    size_bytes      BIGINT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.3 JSONB `graph` Column

Stores canonical workflow format (see [Section 6](#6-workflow-storage-format)).

### 3.4 Retention Policy (Production)

| Table | Retention | Action |
|-------|-----------|--------|
| `executions` | 90 days default | Cron job archives to cold storage |
| `execution_logs` | 30 days | Truncate with execution |
| `artifacts` | Linked to execution | Delete blobs when execution deleted |
| `workflow_versions` | Unlimited | User may delete old versions manually |

---

## 4. API Endpoints

**Base URL:** `/api/v1`  
**Auth:** `Authorization: Bearer <access_token>` (except auth routes)  
**Errors:** RFC 7807 `application/problem+json`

### 4.1 Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Create user |
| POST | `/auth/login` | Returns access + refresh tokens |
| POST | `/auth/refresh` | Rotate access token |
| POST | `/auth/logout` | Invalidate refresh token |
| GET | `/auth/me` | Current user profile |

### 4.2 Projects

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects` | List user's projects |
| POST | `/projects` | Create project |
| GET | `/projects/{id}` | Get project |
| PATCH | `/projects/{id}` | Update name/description |
| DELETE | `/projects/{id}` | Delete project + cascades |

### 4.3 Workflows

| Method | Path | Description |
|--------|------|-------------|
| GET | `/projects/{project_id}/workflows` | List workflows |
| POST | `/projects/{project_id}/workflows` | Create empty workflow |
| GET | `/workflows/{id}` | Workflow + current graph |
| PATCH | `/workflows/{id}` | Update metadata |
| DELETE | `/workflows/{id}` | Delete workflow |
| POST | `/workflows/{id}/versions` | Save new graph version |
| GET | `/workflows/{id}/versions` | List versions |
| GET | `/workflows/{id}/versions/{version_id}` | Get specific version |
| POST | `/workflows/{id}/validate` | Validate graph without running |
| POST | `/workflows/{id}/export` | Download JSON |
| POST | `/workflows/import` | Import JSON into project |

### 4.4 Executions

| Method | Path | Description |
|--------|------|-------------|
| POST | `/workflows/{id}/execute` | Start run (body: optional version_id, from_node_id) |
| GET | `/workflows/{id}/executions` | Paginated history |
| GET | `/executions/{id}` | Status + node_executions summary |
| POST | `/executions/{id}/cancel` | Cancel queued/running |
| GET | `/executions/{id}/logs` | Aggregated logs (`?node_id=`) |
| WS | `/executions/{id}/stream` | Live status events |

### 4.5 Artifacts & Previews

| Method | Path | Description |
|--------|------|-------------|
| GET | `/artifacts/{id}` | Metadata |
| GET | `/artifacts/{id}/download` | Presigned redirect / stream |
| GET | `/artifacts/{id}/preview` | Dataset head (max 100 rows) |
| GET | `/artifacts/{id}/image` | PNG/SVG plot |

### 4.6 Node Catalog

| Method | Path | Description |
|--------|------|-------------|
| GET | `/nodes` | All registered nodes (metadata) |
| GET | `/nodes/{type}` | Parameter JSON Schema + port defs |

### 4.7 Uploads

| Method | Path | Description |
|--------|------|-------------|
| POST | `/projects/{id}/uploads` | Multipart file upload |
| GET | `/uploads/{id}` | Upload metadata |
| DELETE | `/uploads/{id}` | Remove file |

### 4.8 Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness |
| GET | `/ready` | DB + Redis + MinIO checks |

### 4.9 Example Payloads

**POST `/workflows/{id}/versions`**

```json
{
  "graph": { "version": "1.0", "nodes": [], "edges": [], "viewport": { "x": 0, "y": 0, "zoom": 1 } },
  "commit_message": "Add Random Forest branch"
}
```

**POST `/workflows/{id}/execute`**

```json
{
  "workflow_version_id": null,
  "from_node_id": null,
  "node_ids": null
}
```

**Execution response**

```json
{
  "id": "uuid",
  "status": "queued",
  "workflow_version_id": "uuid",
  "created_at": "2026-06-04T10:00:00Z"
}
```

**WebSocket event**

```json
{
  "type": "node.status_changed",
  "execution_id": "uuid",
  "node_id": "node_4",
  "status": "success",
  "duration_ms": 1203,
  "timestamp": "2026-06-04T10:00:05Z"
}
```

---

## 5. Node Execution Engine Design

### 5.1 Core Concepts

| Concept | Definition |
|---------|------------|
| **Node** | Python class with metadata + `execute()` |
| **Port** | Typed input/output slot on a node |
| **Artifact** | Serialized output on disk (parquet, joblib, json, png) |
| **Plan** | Topologically sorted layers of node IDs |
| **Context** | Per-execution sandbox: temp dir, logger, artifact store |

### 5.2 Port Type System (V1)

| Port Type | Python runtime | Valid downstream |
|-----------|----------------|------------------|
| `dataset` | `pd.DataFrame` | cleaning, transform, viz |
| `dataset` (features) | `pd.DataFrame` without target | transform, ML |
| `split` | `TrainTestSplitResult` dataclass | ML, eval |
| `model` | `sklearn` estimator + metadata | eval, viz (importance) |
| `predictions` | `np.ndarray` or `pd.Series` | eval |
| `metrics` | `dict[str, float]` | viz (comparison) |
| `plot` | PNG path | UI display only |

### 5.3 Node Interface

```python
# apps/api/app/nodes/base.py

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

@dataclass
class PortSpec:
    name: str
    type: str
    required: bool = True

@dataclass
class NodeMetadata:
    type: str                    # e.g. "ml.random_forest_classifier"
    label: str
    category: str                # data | cleaning | transform | ml | eval | viz
    icon: str
    input_ports: list[PortSpec]
    output_ports: list[PortSpec]
    parameter_schema: dict       # JSON Schema

@dataclass
class NodeResult:
    outputs: dict[str, Any]      # port_name -> artifact OR runtime object
    metrics: dict[str, float] | None = None
    logs: list[str] | None = None

class BaseNode(ABC):
    metadata: NodeMetadata

    def validate(self, params: dict, input_ports: dict) -> list[str]:
        """Return list of human-readable errors; empty if ok."""
        return []

    @abstractmethod
    def execute(self, ctx: "ExecutionContext", params: dict, inputs: dict) -> NodeResult:
        ...
```

### 5.4 Compiler Pipeline

```python
# Pseudocode — apps/api/app/engine/compiler.py

def compile_workflow(graph: WorkflowGraph) -> ExecutionPlan:
    validate_acyclic(graph)
    validate_port_compatibility(graph)      # edge output.type -> input.type
    validate_required_inputs(graph)
    validate_parameters(graph, node_registry)
    layers = topological_layers(graph)        # nodes in same layer can run parallel (V1: sequential)
    return ExecutionPlan(layers=layers, graph_snapshot=graph)
```

### 5.5 Executor

```python
# apps/api/app/engine/executor.py

async def run_execution(execution_id: UUID):
    plan = load_plan(execution_id)
    artifact_store = ArtifactStore(execution_id)

    for layer in plan.layers:
        for node_id in layer:
            mark_running(execution_id, node_id)
            node_def = plan.graph.get_node(node_id)
            node_cls = registry.get(node_def.type)
            inputs = resolve_inputs(execution_id, node_id, artifact_store)
            params = resolve_params(node_def.parameters)

            try:
                result = await asyncio.to_thread(
                    node_cls().execute, ctx, params, inputs
                )
                persist_outputs(execution_id, node_id, result, artifact_store)
                mark_success(execution_id, node_id)
                emit_ws_event(...)
            except Exception as e:
                mark_failed(execution_id, node_id, e)
                mark_execution_failed(execution_id)
                return
    mark_execution_success(execution_id)
```

### 5.6 Artifact Serialization

| Kind | Format | Storage path |
|------|--------|--------------|
| Dataset | Apache Parquet | `executions/{id}/nodes/{node_id}/dataset.parquet` |
| Model | joblib | `.../model.joblib` |
| Metrics | JSON | `.../metrics.json` |
| Plot | PNG | `.../plot.png` |
| Split | JSON + parquet refs | `.../split.json` |

### 5.7 Complete V1 Node Registry (38 nodes)

| Type ID | Label | Category |
|---------|-------|----------|
| `data.csv_upload` | CSV Upload | data |
| `data.excel_upload` | Excel Upload | data |
| `cleaning.drop_missing` | Drop Missing Values | cleaning |
| `cleaning.fill_missing` | Fill Missing Values | cleaning |
| `cleaning.remove_duplicates` | Remove Duplicates | cleaning |
| `transform.standard_scaler` | StandardScaler | transform |
| `transform.minmax_scaler` | MinMaxScaler | transform |
| `transform.label_encoder` | LabelEncoder | transform |
| `transform.onehot_encoder` | OneHotEncoder | transform |
| `transform.train_test_split` | Train/Test Split | transform |
| `ml.logistic_regression` | Logistic Regression | ml |
| `ml.decision_tree_classifier` | Decision Tree | ml |
| `ml.random_forest_classifier` | Random Forest | ml |
| `ml.svm_classifier` | SVM | ml |
| `ml.knn_classifier` | KNN | ml |
| `ml.naive_bayes` | Naive Bayes | ml |
| `ml.linear_regression` | Linear Regression | ml |
| `ml.decision_tree_regressor` | Decision Tree Regressor | ml |
| `ml.random_forest_regressor` | Random Forest Regressor | ml |
| `ml.svr` | SVR | ml |
| `ml.kmeans` | KMeans | ml |
| `ml.dbscan` | DBSCAN | ml |
| `eval.accuracy` | Accuracy | eval |
| `eval.precision` | Precision | eval |
| `eval.recall` | Recall | eval |
| `eval.f1` | F1 Score | eval |
| `eval.confusion_matrix` | Confusion Matrix | eval |
| `eval.roc_curve` | ROC Curve | eval |
| `eval.mae` | MAE | eval |
| `eval.mse` | MSE | eval |
| `eval.rmse` | RMSE | eval |
| `eval.r2` | R² Score | eval |
| `viz.dataset_preview` | Dataset Preview | viz |
| `viz.correlation_matrix` | Correlation Matrix | viz |
| `viz.feature_importance` | Feature Importance | viz |
| `viz.model_comparison` | Model Comparison | viz |

### 5.8 Special Node Behaviors

**Train/Test Split** outputs `split` artifact containing:
- `X_train`, `X_test`, `y_train`, `y_test` parquet keys
- `task_type`: `classification` | `regression`
- `target_column` name

**ML nodes** accept either:
- `dataset` + params `target_column`, OR
- `split` port (preferred after split node)

**Eval nodes** require `model` + `split` or `predictions`

**Model Comparison** accepts multiple `metrics` artifacts via dynamic port OR single merged input from parallel branches (use `metrics` port + tag per model name param)

---

## 6. Workflow Storage Format

### 6.1 Canonical JSON Schema

```json
{
  "version": "1.0",
  "meta": {
    "name": "Titanic Classification",
    "description": "Beginner pipeline"
  },
  "viewport": { "x": 0, "y": 0, "zoom": 1 },
  "nodes": [
    {
      "id": "node_1",
      "type": "data.csv_upload",
      "position": { "x": 80, "y": 120 },
      "parameters": {
        "upload_id": "uuid-of-upload",
        "delimiter": ",",
        "encoding": "utf-8",
        "has_header": true
      }
    },
    {
      "id": "node_5",
      "type": "ml.random_forest_classifier",
      "position": { "x": 600, "y": 200 },
      "parameters": {
        "n_estimators": 100,
        "max_depth": null,
        "random_state": 42
      }
    }
  ],
  "edges": [
    {
      "id": "edge_1",
      "source": { "node": "node_1", "port": "dataset" },
      "target": { "node": "node_2", "port": "dataset" }
    }
  ]
}
```

### 6.2 Validation Rules

| Rule | Error code |
|------|------------|
| Graph must be DAG (except viz-only side branches) | `CYCLE_DETECTED` |
| Edge port types must match | `PORT_TYPE_MISMATCH` |
| Unknown `node.type` | `UNKNOWN_NODE` |
| Missing required parameter | `INVALID_PARAMS` |
| Orphan nodes (no path from data source) | `ORPHAN_NODE` |
| Multiple data sources without merge | `MULTIPLE_SOURCES` (warning) |
| ML classifier on non-numeric labels without encoder | `VALIDATION_WARNING` |

### 6.3 Checksum

```python
import hashlib, json

def graph_checksum(graph: dict) -> str:
    canonical = json.dumps(graph, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode()).hexdigest()
```

### 6.4 Export/Import

- Export bundles: `workflow.json` + optional `README.md`
- Import assigns new UUIDs for nodes; remaps `upload_id` if file missing → validation error

---

## 7. Frontend Architecture

### 7.1 App Router Structure

| Route | Purpose |
|-------|---------|
| `/login`, `/register` | Auth |
| `/projects` | Project list |
| `/workflows/[id]` | **Main canvas editor** |
| `/workflows/[id]/runs` | Execution history |
| `/workflows/[id]/runs/[executionId]` | Run detail + previews |

### 7.2 Canvas Module

```
features/canvas/
├── Canvas.tsx              # ReactFlow wrapper
├── NodePalette.tsx         # searchable draggable list
├── ParameterPanel.tsx      # right sidebar
├── ExecutionToolbar.tsx    # Run / Stop / status
├── hooks/
│   ├── useCanvasSync.ts    # debounced save to API
│   ├── useExecutionStream.ts
│   └── usePortValidation.ts
└── utils/
    ├── graphAdapter.ts     # ReactFlow <-> API graph
    └── layout.ts
```

### 7.3 React Flow Integration

- **Custom nodes:** one generic `WorkflowNode` component; styling by `category` color
- **Handles:** dynamic per port from node catalog
- **Edge validation:** `onConnect` calls port compatibility check client-side + server validate on save
- **Execution overlay:** CSS border classes `node-status-running`, `node-status-success`, `node-status-failed`

### 7.4 Dynamic Parameter Forms

- Fetch `GET /nodes/{type}` → JSON Schema
- Render with `@rjsf/core` or custom shadcn form from schema
- File params: upload widget → sets `upload_id`

### 7.5 Results Panel

| Tab | Content |
|-----|---------|
| Logs | streaming `execution_logs` |
| Data | dataset preview table |
| Metrics | key-value cards |
| Plots | `<img>` from artifact endpoint |
| Models | metadata + download joblib |

### 7.6 Tech Choices

| Concern | Choice |
|---------|--------|
| UI kit | shadcn/ui + Tailwind |
| Data fetching | TanStack Query v5 |
| Canvas state | Zustand + immer |
| Forms | react-hook-form + zod (from JSON schema conversion) |
| API client | openapi-fetch (generated from FastAPI schema) |

---

## 8. Backend Architecture

### 8.1 Module Responsibilities

| Module | Files | Role |
|--------|-------|------|
| `api/v1/*` | routers | HTTP thin layer |
| `services/*` | business logic | Transactions, authorization |
| `engine/*` | compiler, executor | Domain-critical path |
| `nodes/*` | 38 node classes | sklearn/pandas ops |
| `workers/tasks.py` | ARQ jobs | Async execution |
| `ws/execution_hub.py` | WebSocket manager | Pub/sub per execution |

### 8.2 Dependency Injection (FastAPI)

```python
# dependencies.py
async def get_db() -> AsyncSession: ...
async def get_current_user(token: str = Depends(oauth2_scheme)) -> User: ...
async def get_storage() -> ArtifactStorage: ...
```

### 8.3 Authorization Model (V1)

- User owns projects
- All workflow/execution resources scoped to `project.owner_id == current_user.id`
- No sharing in V1 (roadmap: project members in V1.1)

### 8.4 Background Worker

```python
# workers/tasks.py
async def execute_workflow_task(ctx, execution_id: str):
    await run_execution(UUID(execution_id))
```

ARQ settings:
- `max_jobs = 4`
- `job_timeout = 3600` (1h for large datasets)
- `retry_jobs = False` (ML runs not idempotent by default unless cache hits)

### 8.5 Configuration (`config.py`)

| Env var | Default | Description |
|---------|---------|-------------|
| `DATAFLOW_DATABASE_URL` | — | PostgreSQL async URL |
| `DATAFLOW_REDIS_URL` | `redis://redis:6379` | Queue |
| `DATAFLOW_S3_ENDPOINT` | MinIO URL | Artifact storage |
| `DATAFLOW_S3_BUCKET` | `dataflow-artifacts` | |
| `DATAFLOW_JWT_SECRET` | — | Required production |
| `DATAFLOW_MAX_UPLOAD_MB` | `100` | CSV/Excel limit |
| `DATAFLOW_MAX_ROWS` | `2000000` | Safety cap |

### 8.6 OpenAPI

- Auto-generated at `/api/v1/openapi.json`
- CI exports to `docs/api/openapi.json`
- Script regenerates TypeScript client for web

---

## 9. Authentication System

### 9.1 Strategy

| Aspect | V1 Implementation |
|--------|-------------------|
| Protocol | Email + password (local accounts) |
| Tokens | JWT access (15 min) + refresh (7 days) |
| Password hash | bcrypt via `passlib` |
| Storage | `users` table; refresh tokens in `refresh_tokens` table or Redis denylist |
| Frontend | httpOnly cookie for refresh OR secure localStorage access token (prefer cookie pair for production) |

### 9.2 Refresh Token Table

```sql
CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  CHAR(64) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
```

### 9.3 Auth Flow

```
Register → hash password → create user → issue tokens
Login → verify password → issue tokens
API call → Bearer access token → decode JWT → load user
401 → POST /auth/refresh → new access token
Logout → revoke refresh token
```

### 9.4 JWT Payload

```json
{
  "sub": "user-uuid",
  "email": "lea@university.edu",
  "exp": 1717500000,
  "type": "access"
}
```

### 9.5 Security Checklist (V1 Production)

- [ ] `JWT_SECRET` min 32 random bytes
- [ ] Rate limit login: 10/min/IP
- [ ] Password min length 8 + breach check optional (HaveIBeenPwned k-anonymity)
- [ ] CORS restricted to `WEB_ORIGIN`
- [ ] HTTPS only in production

---

## 10. State Management

### 10.1 Division of State

| State type | Tool | Examples |
|------------|------|----------|
| **Server state** | TanStack Query | workflows, executions, node catalog, artifacts |
| **Client UI state** | Zustand | canvas nodes/edges, selection, panel open |
| **Session** | httpOnly cookie / memory | auth tokens |
| **URL state** | Next.js searchParams | active tab, selected execution |

### 10.2 Canvas Store (Zustand)

```typescript
interface CanvasStore {
  workflowId: string;
  nodes: Node[];
  edges: Edge[];
  isDirty: boolean;
  selectedNodeId: string | null;
  executionOverlay: Record<string, NodeExecutionStatus>;

  setGraph: (nodes: Node[], edges: Edge[]) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  markClean: () => void;
  updateNodeParameter: (nodeId: string, key: string, value: unknown) => void;
}
```

### 10.3 Sync Strategy

```
Canvas edit → debounce 2s → POST /workflows/{id}/versions (if dirty)
            → on blur of parameter panel → immediate save
Run click   → POST execute → poll/WS → update executionOverlay in store
```

### 10.4 TanStack Query Keys

```typescript
['projects']
['workflows', projectId]
['workflow', workflowId]
['workflow-versions', workflowId]
['executions', workflowId]
['execution', executionId]
['node-catalog']
['artifact-preview', artifactId]
```

### 10.5 Optimistic Updates

- **Not used** for execution status (server is source of truth via WS)
- **Used** for workflow rename (PATCH metadata)

---

## 11. Error Handling Strategy

### 11.1 Error Taxonomy

| Layer | Code prefix | Example |
|-------|-------------|---------|
| Validation | `VALIDATION_*` | `VALIDATION_PORT_MISMATCH` |
| Auth | `AUTH_*` | `AUTH_INVALID_CREDENTIALS` |
| Resource | `RESOURCE_*` | `RESOURCE_NOT_FOUND` |
| Execution | `EXEC_*` | `EXEC_NODE_FAILED` |
| System | `SYSTEM_*` | `SYSTEM_STORAGE_UNAVAILABLE` |

### 11.2 API Error Format (RFC 7807)

```json
{
  "type": "https://dataflow.studio/errors/validation",
  "title": "Graph validation failed",
  "status": 422,
  "detail": "Port 'model' cannot connect to port 'dataset'",
  "instance": "/api/v1/workflows/abc/validate",
  "errors": [
    { "node_id": "node_5", "field": "edges", "message": "Port type mismatch" }
  ]
}
```

### 11.3 Node Execution Errors

```json
{
  "node_id": "node_7",
  "error_type": "ValueError",
  "message": "y contains NaN after drop missing step",
  "traceback": "...",
  "remediation": "Add Fill Missing Values before Train/Test Split"
}
```

Stored in `node_executions.error_detail`; never expose full traceback to UI in production (config flag `SHOW_TRACEBACK=false`).

### 11.4 Frontend Handling

| Scenario | UX |
|----------|-----|
| 401 | Redirect to login |
| 422 validation | Toast + highlight node red |
| Node failed | Open logs panel, scroll to node |
| Network error | Retry banner |
| WS disconnect | Fall back to polling every 2s |

### 11.5 Logging (Backend)

- Structured JSON logs (`structlog`)
- `correlation_id` per execution propagated through worker
- Log levels: INFO for node start/end, ERROR for failures

---

## 12. Execution Lifecycle

### 12.1 State Diagram — Execution

```
                    ┌─────────┐
                    │ QUEUED  │
                    └────┬────┘
                         │ worker picks up
                         ▼
                    ┌─────────┐
         ┌─────────│ RUNNING │─────────┐
         │         └────┬────┘         │
         │ cancel       │              │ unhandled error
         ▼              │ success      ▼
   ┌───────────┐        │         ┌─────────┐
   │ CANCELLED │        │         │ FAILED  │
   └───────────┘        ▼         └─────────┘
                    ┌─────────┐
                    │ SUCCESS │
                    └─────────┘
```

### 12.2 State Diagram — Node

```
PENDING → READY → RUNNING → SUCCESS
                ↘         ↘ FAILED
                 SKIPPED (upstream failed)
```

### 12.3 Lifecycle Steps (Detailed)

| Step | Actor | Action |
|------|-------|--------|
| 1 | API | Client POST `/execute` |
| 2 | API | Load `workflow_versions` graph |
| 3 | API | `compiler.compile()` → on failure return 422 |
| 4 | API | Insert `executions` row status=`queued` |
| 5 | API | Insert `node_executions` all `pending` |
| 6 | API | Enqueue ARQ job `execute_workflow_task` |
| 7 | Worker | Set execution `running`, `started_at` |
| 8 | Worker | For each layer/node: resolve inputs from `artifact_links` |
| 9 | Worker | Run node in thread pool |
| 10 | Worker | Write artifacts to MinIO, rows to `artifacts` |
| 11 | Worker | Emit WS `node.status_changed` |
| 12 | Worker | On all success: execution `success` |
| 13 | Client | WS/poll → render results |

### 12.4 Partial Execution (V1.1 within scope if time)

- `from_node_id` + include all downstream nodes
- Invalidate cached artifacts for affected subgraph

### 12.5 Cancellation

- User POST `/cancel` → flag in Redis `execution:{id}:cancelled`
- Worker checks between nodes → stop, mark `cancelled`

---

## 13. MVP Scope

### 13.1 MVP Definition (Week 8 — Internal Alpha)

**Goal:** One complete classification pipeline runnable by a student.

| Included | Excluded |
|----------|----------|
| Auth (register/login) | Password reset email |
| 1 project, N workflows | Project sharing |
| Canvas + 15 core nodes | All 38 nodes |
| CSV upload only | Excel |
| Sequential executor | Parallel layers |
| Accuracy + confusion matrix | ROC, full comparison |
| Dataset preview | Correlation matrix |
| Docker Compose dev | Production Helm |

### 13.2 Production V1.0 Scope (Week 18 — Public Release)

Everything in the user feature list:

- All **38 nodes**
- CSV + Excel
- Full metrics + viz
- WebSocket live status
- Export/import workflow JSON
- 5 tutorial workflows
- Docs site (MD in repo)
- CI/CD + release binaries (Docker images)

### 13.3 Out of Scope (V1 — Explicit)

| Feature | Target version |
|---------|----------------|
| PostgreSQL data source | V2 |
| Scheduling | V2 |
| Python script node | V2 |
| Git integration | V1.1 optional |
| Multi-user collaboration | V1.1 |
| GPU / deep learning | Phase 5 |

---

## 14. Development Phases

### Phase 0 — Foundation (Week 1–2)

- Monorepo, Docker Compose, CI skeleton
- DB migrations, User/Project/Workflow models
- Auth endpoints + login UI

### Phase 1 — Canvas & Storage (Week 3–4)

- React Flow editor, node palette (static list)
- Save/load workflow versions
- Graph validation API

### Phase 2 — Execution Engine (Week 5–7)

- Node SDK + 10 nodes (CSV, clean, scale, split, RF, accuracy)
- ARQ worker, artifact store
- Run workflow end-to-end

### Phase 3 — Full Node Catalog (Week 8–11)

- Remaining ML, eval, viz nodes
- Parameter forms from JSON Schema
- Results panel (plots, preview)

### Phase 4 — Production Hardening (Week 12–15)

- WebSocket, cancellation, error UX
- Limits, retention, security pass
- E2E tests, load test baseline

### Phase 5 — Release (Week 16–18)

- Tutorials, README, screenshots
- OpenAPI client generation
- v1.0.0 tag, Docker Hub publish, launch post

---

## 15. Sprint Planning

**Sprint length:** 2 weeks  
**Total sprints:** 9 (18 weeks)

### Sprint 1 (Days 1–10): Scaffold & Auth

| ID | Story | Points |
|----|-------|--------|
| S1-1 | Monorepo + Docker Compose (api, web, postgres, redis, minio) | 3 |
| S1-2 | Alembic migrations users/projects | 3 |
| S1-3 | Auth API register/login/refresh/me | 5 |
| S1-4 | Next.js auth pages + protected layout | 5 |
| S1-5 | CI: lint + test on PR | 2 |

**Sprint goal:** User can register and land on empty projects page.

### Sprint 2 (Days 11–20): Projects & Workflow CRUD

| ID | Story | Points |
|----|-------|--------|
| S2-1 | Projects CRUD API + UI | 3 |
| S2-2 | Workflows CRUD API | 5 |
| S2-3 | Workflow versions save/load | 5 |
| S2-4 | Empty canvas route with React Flow | 5 |
| S2-5 | Node catalog static JSON (frontend) | 2 |

**Sprint goal:** User creates workflow and sees empty canvas.

### Sprint 3 (Days 21–30): Canvas UX

| ID | Story | Points |
|----|-------|--------|
| S3-1 | Node palette drag-drop | 5 |
| S3-2 | Port handles + edge validation | 5 |
| S3-3 | Parameter panel (hardcoded for 3 nodes) | 5 |
| S3-4 | Debounced autosave versions | 3 |
| S3-5 | POST /validate with error display | 3 |

**Sprint goal:** User builds graph visually and saves it.

### Sprint 4 (Days 31–40): Engine Core

| ID | Story | Points |
|----|-------|--------|
| S4-1 | BaseNode + registry | 5 |
| S4-2 | Compiler (DAG + port types) | 8 |
| S4-3 | Artifact store (MinIO) | 5 |
| S4-4 | CSV upload node + upload API | 5 |
| S4-5 | Executor sequential (no queue yet) | 8 |

**Sprint goal:** API executes CSV → drop missing → preview (sync).

### Sprint 5 (Days 41–50): Async Execution

| ID | Story | Points |
|----|-------|--------|
| S5-1 | ARQ worker + job enqueue | 5 |
| S5-2 | execution + node_execution tables | 5 |
| S5-3 | Cleaning + transform nodes (5) | 8 |
| S5-4 | Train/test split + RF + accuracy | 8 |
| S5-5 | Run button + polling status UI | 5 |

**Sprint goal:** Full classification pipeline async on canvas.

### Sprint 6 (Days 51–60): ML & Eval Nodes

| ID | Story | Points |
|----|-------|--------|
| S6-1 | All classification algorithms (6) | 8 |
| S6-2 | All regression algorithms (4) | 5 |
| S6-3 | Clustering KMeans + DBSCAN | 5 |
| S6-4 | Classification metrics nodes (6) | 8 |
| S6-5 | Regression metrics nodes (4) | 5 |

**Sprint goal:** All ML and eval nodes operational.

### Sprint 7 (Days 61–70): Visualization & Excel

| ID | Story | Points |
|----|-------|--------|
| S7-1 | Excel upload node | 3 |
| S7-2 | Dataset preview + correlation heatmap | 5 |
| S7-3 | Feature importance + ROC plot | 8 |
| S7-4 | Model comparison node + UI | 5 |
| S7-5 | JSON Schema driven parameter forms | 8 |

**Sprint goal:** Complete node catalog with viz.

### Sprint 8 (Days 71–80): Production Features

| ID | Story | Points |
|----|-------|--------|
| S8-1 | WebSocket execution stream | 5 |
| S8-2 | Cancel execution | 3 |
| S8-3 | Export/import workflow | 3 |
| S8-4 | Execution history page | 5 |
| S8-5 | Rate limits + upload size guards | 3 |
| S8-6 | Security hardening pass | 5 |

**Sprint goal:** Production-grade run experience.

### Sprint 9 (Days 81–90): Release

| ID | Story | Points |
|----|-------|--------|
| S9-1 | E2E Playwright: 3 tutorial flows | 8 |
| S9-2 | Load test: 10 concurrent executions | 3 |
| S9-3 | 5 tutorial workflows + docs | 5 |
| S9-4 | Docker release images + README | 5 |
| S9-5 | Bug bash + polish | 8 |

**Sprint goal:** v1.0.0 public release.

---

## 16. Milestones

| Milestone | Week | Date (from Jun 9, 2026) | Criteria |
|-----------|------|-------------------------|----------|
| **M0: Dev Environment** | 1 | Jun 13 | `docker compose up` works |
| **M1: Auth Complete** | 2 | Jun 20 | Register/login E2E |
| **M2: Canvas Alpha** | 4 | Jul 4 | Save/load graph |
| **M3: First Pipeline** | 6 | Jul 18 | CSV→RF→Accuracy runs async |
| **M4: MVP Internal** | 8 | Aug 1 | 15 nodes, demo to stakeholders |
| **M5: Feature Complete** | 12 | Aug 29 | All 38 nodes pass integration tests |
| **M6: Beta** | 14 | Sep 12 | 10 external testers, no P0 bugs |
| **M7: RC** | 16 | Sep 26 | Docs + Docker release candidate |
| **M8: v1.0.0 Public** | 18 | Oct 10 | GitHub release, launch announcement |

---

## 17. Technical Risks

| ID | Risk | Prob. | Impact | Mitigation |
|----|------|-------|--------|------------|
| T-01 | Large CSV exhausts RAM | High | High | `MAX_ROWS`, chunked read, spill parquet early |
| T-02 | sklearn object too large for joblib | Med | Med | Store coefficients only for linear models option |
| T-03 | React Flow perf with 50+ nodes | Med | Med | Virtualize palette; limit canvas nodes soft warning |
| T-04 | Port type graph complexity | High | High | Central `ports.py` registry; exhaustive unit tests |
| T-05 | Train/test leakage in UI | Med | High | Docs + template warnings; split node enforced color |
| T-06 | ARQ job lost on Redis flush | Low | High | Persistent queue; execution stays `queued` → reaper resets |
| T-07 | MinIO unavailable | Low | High | `/ready` check; fail fast with clear error |
| T-08 | JWT secret misconfiguration | Med | Critical | Startup validator refuses weak secrets in prod |
| T-09 | OneHot + Tree model feature names | Med | Med | Store feature_names_in artifact metadata |
| T-10 | Scope creep (add deployment) | High | High | Lock V1 checklist in this doc |

---

## 18. Testing Strategy

### 18.1 Test Pyramid

```
        ┌─────────┐
        │  E2E 5% │  Playwright (3 golden paths)
        ┌─────────┴─────────┐
        │ Integration 25%  │  API + DB + MinIO
        ┌─────────┴─────────┐
        │   Unit 70%       │  compiler, nodes, schemas
        └───────────────────┘
```

### 18.2 Unit Tests (pytest)

| Area | Cases |
|------|-------|
| `compiler.py` | cycles, port mismatch, orphan, valid DAG |
| Each node | minimal fixture DataFrame in/out |
| `graph_checksum` | deterministic |
| `auth` | password hash, JWT expiry |

```bash
cd apps/api && pytest tests/unit -v --cov=app --cov-report=term-missing
# Target: ≥ 85% on engine/ and nodes/
```

### 18.3 Integration Tests

| Test | Description |
|------|-------------|
| `test_execute_classification` | Full pipeline via API |
| `test_execute_regression` | Linear regression + RMSE |
| `test_upload_csv` | Multipart → used in graph |
| `test_auth_flow` | register → login → protected route |

Uses Testcontainers PostgreSQL + Redis + MinIO OR docker-compose test profile.

### 18.4 E2E Tests (Playwright)

| ID | Flow |
|----|------|
| E2E-1 | Register → create project → create workflow |
| E2E-2 | Build Titanic-like pipeline → Run → see accuracy |
| E2E-3 | Import workflow JSON → Run → model comparison chart visible |

### 18.5 Manual QA Checklist (Pre-release)

- [ ] Excel file with multiple sheets
- [ ] Dataset with 500k rows (under limit)
- [ ] Invalid graph shows node-level errors
- [ ] Cancel mid-run stops before next node
- [ ] Dark mode readable (if shipped)
- [ ] Mobile not supported message on canvas

### 18.6 CI Pipeline

```yaml
# On PR:
# - api: ruff, mypy, pytest
# - web: eslint, tsc, vitest component tests
# - e2e: nightly only (expensive)
```

---

## 19. Implementation Roadmap — Day 1 to Public Release

**Start date assumption:** Monday, June 9, 2026  
**Release date:** Friday, October 10, 2026 (v1.0.0)

### Week 1 — Days 1–5: Repository & Infrastructure

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D1** | Init monorepo; root README, LICENSE (Apache-2.0), `.gitignore` | Git repo |
| **D1** | `docker-compose.yml`: postgres, redis, minio, api, worker, web | `docker compose up` boots |
| **D2** | FastAPI skeleton: `main.py`, health routes, config, structlog | `/health` 200 |
| **D2** | SQLAlchemy async session; Alembic init | Migrations run |
| **D3** | Migration: users, projects, workflows, workflow_versions | Tables exist |
| **D3** | User model + password hashing utilities | — |
| **D4** | Auth routes: register, login, refresh, me | Postman collection works |
| **D4** | JWT middleware + `get_current_user` dependency | Protected route 401/200 |
| **D5** | Next.js app scaffold (App Router, Tailwind, shadcn) | Web on :3000 |
| **D5** | Login/register pages; API client with token storage | Auth E2E manual |

### Week 2 — Days 6–10: Projects & Workflow API

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D6** | Projects CRUD API + ownership checks | — |
| **D6** | Projects list/create UI | — |
| **D7** | Workflows CRUD under project | — |
| **D7** | Workflow list UI + "New workflow" | — |
| **D8** | `POST /workflows/{id}/versions` + checksum | Version rows |
| **D8** | `GET` workflow returns current graph | — |
| **D9** | Install React Flow; canvas page layout (3-column) | Empty canvas |
| **D9** | Zustand canvas store + graph adapter types | — |
| **D10** | Wire save: debounced POST version | Graph persists on reload |
| **D10** | Sprint 1 demo + retrospective | **M1 Auth Complete** |

### Week 3 — Days 11–15: Canvas Interactions

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D11** | Node catalog JSON (all 38 types metadata only) | `packages/shared/node-catalog.v1.json` |
| **D11** | Node palette component with categories | — |
| **D12** | Drag palette → canvas creates node with UUID | — |
| **D12** | Custom `WorkflowNode` component + category colors | — |
| **D13** | Port handles from catalog (input left, output right) | — |
| **D13** | `onConnect` client port validation | — |
| **D14** | Parameter panel shell (right sidebar) | — |
| **D14** | Hardcode forms: csv_upload, drop_missing, train_test_split | — |
| **D15** | `POST /workflows/{id}/validate` backend stub | Validation errors in UI |

### Week 4 — Days 16–20: Graph Validation & Uploads

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D16** | `engine/ports.py` type compatibility matrix | — |
| **D16** | Compiler: cycle detection, topological sort | Unit tests green |
| **D17** | Compiler: port validation, required inputs | — |
| **D17** | Validate API returns node-specific errors | — |
| **D18** | MinIO client wrapper `ArtifactStorage` | — |
| **D18** | `POST /projects/{id}/uploads` multipart | — |
| **D19** | Upload UI widget in parameter panel | — |
| **D19** | `nodes/base.py` + registry loader | — |
| **D20** | `data.csv_upload` node implementation | — |
| **D20** | **M2 Canvas Alpha** | Save/load/validate graph |

### Week 5 — Days 21–25: Execution Engine (Sync)

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D21** | `ExecutionContext` + temp directory per run | — |
| **D21** | `cleaning.drop_missing`, `cleaning.fill_missing` | — |
| **D22** | `transform.standard_scaler`, `transform.minmax_scaler` | — |
| **D22** | `transform.train_test_split` → split artifact | — |
| **D23** | `ml.random_forest_classifier` + `ml.linear_regression` | — |
| **D23** | `eval.accuracy`, `eval.rmse` | — |
| **D24** | `executor.py` sequential (sync in API for debug) | — |
| **D24** | `executions` + `node_executions` tables migration | — |
| **D25** | `POST /execute` sync path end-to-end test | CSV→RF→Accuracy |

### Week 6 — Days 26–30: Async Worker

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D26** | ARQ worker setup + `execute_workflow_task` | Worker consumes jobs |
| **D26** | Remove sync execute; enqueue only | — |
| **D27** | Execution status transitions + timestamps | — |
| **D27** | `GET /executions/{id}` + node status payload | — |
| **D28** | Run toolbar UI (Run/Stop) + polling | — |
| **D28** | Node border status overlay on canvas | — |
| **D29** | `execution_logs` + log tail in UI | — |
| **D29** | `viz.dataset_preview` node + preview endpoint | — |
| **D30** | Internal demo: classification pipeline | **M3 First Pipeline** |

### Week 7 — Days 31–35: Cleaning & Transform Complete

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D31** | `cleaning.remove_duplicates` | — |
| **D31** | `transform.label_encoder`, `transform.onehot_encoder` | — |
| **D32** | Encoder + ML integration tests | — |
| **D32** | `data.excel_upload` node (openpyxl) | — |
| **D33** | Remaining classification nodes (5) | — |
| **D33** | `eval.precision`, `eval.recall`, `eval.f1` | — |
| **D34** | `eval.confusion_matrix` plot output | — |
| **D34** | Plot render in results panel | — |
| **D35** | Regression nodes (4) + metrics (4) | — |

### Week 8 — Days 36–40: Clustering & MVP

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D36** | `ml.kmeans`, `ml.dbscan` | — |
| **D36** | `eval.roc_curve` + AUC in metrics | — |
| **D37** | `viz.correlation_matrix` | — |
| **D37** | `viz.feature_importance` | — |
| **D38** | Bug fixes from internal testing | — |
| **D38** | Sample workflow: Titanic classification JSON | — |
| **D39** | Sample workflow: House prices regression | — |
| **D39** | Documentation: quickstart.md | — |
| **D40** | MVP stakeholder demo | **M4 MVP Internal** |

### Week 9–10 — Days 41–50: Schema Forms & Comparison

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D41–42** | JSON Schema for each node params; codegen or hand-write | `parameter_schema` in registry |
| **D43–44** | Generic `ParameterForm` from JSON Schema (rjsf) | All nodes configurable |
| **D45** | `viz.model_comparison` (multi-metrics input) | — |
| **D46** | Branching graph: two models → comparison | Integration test |
| **D47** | Export `POST /workflows/{id}/export` | JSON download |
| **D48** | Import workflow route + UI | — |
| **D49** | Edge cases: missing upload, empty dataset errors | — |
| **D50** | **M5 midpoint review** — all 38 nodes listed in test matrix | — |

### Week 11 — Days 51–55: WebSocket & Cancel

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D51** | `ws/execution_hub.py` connection manager | — |
| **D52** | Emit events from worker via Redis pub/sub | — |
| **D52** | Frontend `useExecutionStream` hook | Live updates |
| **D53** | `POST /executions/{id}/cancel` | — |
| **D54** | Cancel checks between nodes in executor | — |
| **D55** | Remove polling except WS fallback | — |

### Week 12 — Days 56–60: Runs History & UX

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D56** | `/workflows/[id]/runs` page | History table |
| **D57** | Run detail page with tabs (logs, data, metrics, plots) | — |
| **D58** | Dataset preview table (virtualized) | — |
| **D59** | Loading states, empty states, error toasts | — |
| **D60** | **M5 Feature Complete** — all nodes green in CI | — |

### Week 13 — Days 61–65: Security & Limits

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D61** | `MAX_UPLOAD_MB`, `MAX_ROWS` enforcement | — |
| **D62** | Rate limiting (slowapi) on auth + execute | — |
| **D63** | CORS, security headers, prod config split | — |
| **D64** | Refresh token rotation + revoke on logout | — |
| **D65** | Startup validation: secrets, DB connectivity | — |

### Week 14 — Days 66–70: Beta Preparation

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D66** | Playwright E2E-1, E2E-2 | — |
| **D67** | Playwright E2E-3 import flow | — |
| **D68** | Load test script: 10 concurrent runs | Report |
| **D69** | Fix P0/P1 from beta testers | — |
| **D70** | **M6 Beta** release tag `v1.0.0-beta.1` | — |

### Week 15 — Days 71–75: Tutorials & Docs

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D71** | Tutorial 1: Iris classification | `examples/iris.json` |
| **D72** | Tutorial 2: Wine quality regression | — |
| **D73** | Tutorial 3: Customer clustering | — |
| **D74** | Tutorial 4: Model comparison branch | — |
| **D75** | Tutorial 5: Missing data handling | — |

### Week 16 — Days 76–80: Release Candidate

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D76** | OpenAPI export + TS client gen in CI | — |
| **D77** | Production Dockerfiles (multi-stage, non-root) | — |
| **D78** | `docker compose -f docker-compose.prod.yml` | — |
| **D79** | README: install, configure, screenshots | — |
| **D80** | **M7 RC** tag `v1.0.0-rc.1` | — |

### Week 17 — Days 81–85: Polish & Bug Bash

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D81** | UI polish: spacing, icons, keyboard shortcuts (save, run) | — |
| **D82** | Accessibility pass (focus rings, aria labels) | — |
| **D83** | Performance: debounce tuning, large graph test | — |
| **D84** | Final security review checklist | — |
| **D85** | Changelog v1.0.0 | CHANGELOG.md |

### Week 18 — Days 86–90: Public Release

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **D86** | P0 bug fix only | — |
| **D87** | Publish Docker images `dataflowstudio/api:1.0.0` | Docker Hub |
| **D88** | GitHub release notes + demo GIF | — |
| **D89** | Launch blog post / Show HN draft | — |
| **D90** | **M8 v1.0.0 Public Release** | 🚀 |

---

## Appendix A — Day 1 Kickoff Commands

```bash
# Create repo structure
mkdir -p dataflow-studio/{apps/{web,api},packages/shared,scripts,docs,.github/workflows}

# Backend init (uv or poetry)
cd apps/api && uv init && uv add fastapi uvicorn sqlalchemy asyncpg alembic pydantic passlib python-jose arq redis boto3 pandas scikit-learn openpyxl matplotlib seaborn structlog

# Frontend init
cd apps/web && npx create-next-app@latest . --typescript --tailwind --app --src-dir

# Docker
docker compose up -d postgres redis minio
```

## Appendix B — Reference Classification Workflow JSON

See `examples/titanic-classification.v1.json` (to be created Sprint 9).

## Appendix C — Node Parameter Schema Example

```json
{
  "type": "ml.random_forest_classifier",
  "parameter_schema": {
    "type": "object",
    "required": ["target_column"],
    "properties": {
      "target_column": { "type": "string", "title": "Target column" },
      "n_estimators": { "type": "integer", "default": 100, "minimum": 1 },
      "max_depth": { "type": ["integer", "null"], "default": null },
      "random_state": { "type": "integer", "default": 42 }
    }
  }
}
```

## Appendix D — Document Cross-Reference

| Topic | Long-term PRD section | This doc section |
|-------|----------------------|------------------|
| Full vision | §2, §15 | Out of scope |
| Node list | §6.2 | §5.7 |
| Execution engine | §10 | §5, §12 |
| Database | §9 | §3 |
| API | §14 | §4 |

---

*End of V1 Implementation Blueprint — ready for Day 1 development.*
