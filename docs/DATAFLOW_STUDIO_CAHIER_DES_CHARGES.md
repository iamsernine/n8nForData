# DataFlow Studio — Cahier des Charges (Product Requirements Document)

**Document Type:** Master Product & Technical Blueprint  
**Product:** DataFlow Studio (Open Source)  
**Version:** 1.0  
**Status:** Approved for Planning  
**Horizon:** 36 months (2026–2029)  
**Classification:** Public / Open Source Strategy  
**Last Updated:** June 4, 2026  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Product Vision](#2-product-vision)
3. [User Personas](#3-user-personas)
4. [Market Analysis](#4-market-analysis)
5. [Competitive Analysis](#5-competitive-analysis)
6. [Functional Requirements](#6-functional-requirements)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [System Architecture](#8-system-architecture)
9. [Database Design](#9-database-design)
10. [Workflow Execution Engine Design](#10-workflow-execution-engine-design)
11. [Frontend Architecture](#11-frontend-architecture)
12. [Backend Architecture](#12-backend-architecture)
13. [Security Requirements](#13-security-requirements)
14. [API Design](#14-api-design)
15. [Version-by-Version Roadmap](#15-version-by-version-roadmap)
16. [Risks and Challenges](#16-risks-and-challenges)
17. [Monetization Strategy](#17-monetization-strategy)
18. [Open Source Strategy](#18-open-source-strategy)
19. [Future Expansion Opportunities](#19-future-expansion-opportunities)

---

## 1. Executive Summary

**DataFlow Studio** is an open-source, visual workflow platform for Data Science, Machine Learning, Data Engineering, DataOps, and MLOps. Inspired by the interaction model of n8n, it replaces generic automation nodes with domain-specific operations: data ingestion, cleaning, feature engineering, model training, evaluation, deployment, and monitoring—chained on a drag-and-drop canvas without mandatory code.

### Strategic Positioning

| Dimension | Position |
|-----------|----------|
| **Primary audience (V1)** | Students, ML learners, educators |
| **Expansion (V2–V4)** | Data engineers, ML engineers, platform teams, enterprises |
| **Differentiation** | Open source + visual-first + end-to-end data/ML lifecycle + Git-native collaboration |
| **Long-term ambition** | *"GitHub + n8n + Dataiku + KNIME + MLOps"* for data teams |

### Phased Delivery Model

| Version | Codename | Theme | Target Release Window |
|---------|----------|-------|----------------------|
| **V1** | Visual Scikit-Learn Studio | No-code ML on tabular data | Months 0–9 |
| **V2** | Data Engineering Layer | ETL, databases, scheduling, lineage | Months 10–18 |
| **V3** | Big Data Platform | Spark, Kafka, data lake, scale | Months 19–27 |
| **V4** | Full MLOps Platform | Registry, deployment, drift, cloud | Months 28–36 |

### Investment Thesis

- **Problem:** Fragmented toolchain (notebooks + Airflow + MLflow + custom scripts) creates high cognitive load and weak reproducibility for non-experts and small teams.
- **Solution:** Unified visual layer with progressive complexity—learn ML in V1, operate pipelines in V2–V3, productionize in V4.
- **Outcome:** Lower time-to-first-model (V1), lower time-to-reliable-pipeline (V2–V3), lower time-to-production-ML (V4).

### Success Metrics (36-Month)

| KPI | Year 1 | Year 2 | Year 3 |
|-----|--------|--------|--------|
| GitHub stars | 2,000 | 8,000 | 20,000 |
| Monthly active workflows executed | 50K | 500K | 2M |
| Registered deployments (self-hosted) | 500 | 3,000 | 10,000 |
| Enterprise pilots / paying customers | 0–5 | 15 | 50 |
| Contributor count (all-time) | 30 | 120 | 300 |

---

## 2. Product Vision

### 2.1 Vision Statement

> **Enable anyone to design, run, share, and productionize data and machine learning workflows visually—while experts retain full control through code escape hatches, versioning, and extensibility.**

### 2.2 North-Star User Journey

```
CSV → Cleaning → Scaling → Feature Engineering → ML → Evaluation → Deployment → Monitoring
```

Each step is a **node** on a canvas. Edges represent **data artifacts** (datasets, models, metrics, reports) flowing between nodes. Users never write code for the happy path; optional **Python/R/SQL** nodes exist for advanced users (introduced progressively from V2).

### 2.3 Product Principles

| # | Principle | Implication |
|---|-----------|-------------|
| P1 | **Visual first, code optional** | Default UX is drag-and-drop; scripting is advanced mode |
| P2 | **Progressive disclosure** | V1 hides distributed systems; V4 exposes MLOps without overwhelming learners |
| P3 | **Reproducibility by default** | Every run is versioned: inputs, parameters, outputs, environment |
| P4 | **Git-native collaboration** | Workflows export to YAML/JSON; diffable; branchable; reviewable |
| P5 | **Open & extensible** | Node SDK for community connectors and algorithms |
| P6 | **Execution transparency** | Live logs, per-node status, inspectable intermediate datasets |
| P7 | **Fail safely** | Validation before run; clear errors at node level; no silent data loss |

### 2.4 Platform Evolution Archetype

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        DATAFLOW STUDIO — EVOLUTION                          │
├──────────────┬──────────────┬──────────────┬──────────────────────────────┤
│     V1       │      V2      │      V3      │            V4                │
│  Learn ML    │  Move Data   │  Scale Out   │  Ship & Monitor Models       │
│  (tabular)   │  (ETL/DB)    │  (Spark/Kafka)│  (MLOps/Cloud)              │
└──────────────┴──────────────┴──────────────┴──────────────────────────────┘
         │              │              │                    │
         ▼              ▼              ▼                    ▼
    scikit-learn    PostgreSQL      Apache Spark      Model Registry
    pandas          Airflow-like    Kafka             Kubernetes
    matplotlib      scheduling      Data Lake         Drift Detection
```

### 2.5 Long-Term Identity (Year 3+)

| Pillar | Capability |
|--------|------------|
| **GitHub** | Version control, PR reviews, marketplace of workflow templates |
| **n8n** | Visual orchestration, triggers, integrations, scheduling |
| **Dataiku / KNIME** | Rich ML & data prep nodes, collaboration, projects |
| **MLOps** | Experiment tracking, model registry, deployment, monitoring |

---

## 3. User Personas

### 3.1 Primary Personas (V1)

#### Persona A — **Léa, ML Student**
| Attribute | Detail |
|-----------|--------|
| Age / role | 22, Master's in Data Science |
| Goals | Pass ML coursework; understand pipelines without drowning in boilerplate |
| Pain | Jupyter chaos; forgets train/test leakage; weak intuition for preprocessing order |
| Needs | CSV upload, clear node labels, instant metrics & charts, exportable report |
| Success | Builds classification pipeline in < 30 minutes; explains each step to instructor |

#### Persona B — **Prof. Martin, Educator**
| Attribute | Detail |
|-----------|--------|
| Role | University lecturer |
| Goals | Standardized assignments; reproducible student submissions |
| Pain | Grading inconsistent notebooks; environment drift |
| Needs | Template workflows, parameter locking, batch grading export |
| Success | Distributes assignment template; auto-collects metrics from student runs |

### 3.2 Growth Personas (V2–V3)

#### Persona C — **Sam, Data Engineer**
| Goals | Reliable nightly ETL from PostgreSQL → validated warehouse tables |
| Pain | Airflow DAG boilerplate; opaque failures |
| Needs | DB connectors, schema validation, scheduling, lineage graph |

#### Persona D — **Aisha, Analytics Engineer**
| Goals | Large-scale aggregations on Spark; streaming KPIs from Kafka |
| Pain | Context switch between Databricks notebooks and orchestration tools |
| Needs | Spark nodes, cost-aware execution, pipeline monitoring |

### 3.3 Enterprise Personas (V4)

#### Persona E — **Jordan, ML Platform Lead**
| Goals | Governed model promotion dev → staging → prod |
| Pain | Disconnected MLflow, custom deployment scripts, no drift alerts |
| Needs | Model registry, RBAC, audit logs, K8s deployment, cloud IAM integration |

#### Persona F — **Elena, Head of Data / CTO (SMB)**
| Goals | One platform for team; avoid vendor lock-in |
| Pain | Dataiku/Alteryx cost; integration sprawl |
| Needs | Self-hosted enterprise edition, SSO, support SLA |

### 3.4 Anti-Personas (Not Primary in V1)

- Deep learning researchers needing GPU graph builders (Phase 2+ extension)
- Real-time trading systems requiring sub-ms latency (out of scope)
- Non-technical business users doing only BI dashboards (Metabase/Superset better fit)

---

## 4. Market Analysis

### 4.1 Market Context

The **visual data science & MLOps** segment sits at the intersection of:

- **Low-code / no-code development** (~$30B+ global market, double-digit CAGR)
- **MLOps platforms** (~$6B by 2028, ~35% CAGR)
- **Data integration & ETL** (mature, shifting to cloud-native and open source)

Teams increasingly demand **open, self-hosted** alternatives to proprietary suites due to cost, compliance (GDPR, HIPAA), and customization needs.

### 4.2 Target Segments

| Segment | Size (addressable) | Fit | Entry Version |
|---------|-------------------|-----|---------------|
| Education (bootcamps, universities) | Large | Excellent | V1 |
| SMB data teams (5–50 people) | Large | Strong | V2–V3 |
| Mid-market ML platforms | Medium | Strong | V4 |
| Enterprise (regulated) | Medium | Moderate (long sales cycle) | V4 + Enterprise |

### 4.3 Trends Driving Adoption

1. **Citizen data scientists** — analysts need governed ML without PhD-level code
2. **LLM-augmented workflows** — future nodes for feature generation, SQL synthesis (expansion)
3. **Open-source MLOps stack fatigue** — teams want consolidation layer above MLflow/Kubeflow
4. **Data mesh & lineage** — regulatory pressure increases traceability requirements (V2+)
5. **Cloud-agnostic posture** — hybrid/multi-cloud drives self-hosted orchestration

### 4.4 Barriers to Entry

| Barrier | Mitigation |
|---------|------------|
| Incumbent brand trust (Dataiku, Databricks) | Open source + education wedge |
| Technical breadth (ETL + ML + MLOps) | Strict phased roadmap |
| Community vs. product balance | Core maintained by core team; plugins by community |
| Support expectations | Enterprise tier + documentation academy |

---

## 5. Competitive Analysis

### 5.1 Competitive Landscape Matrix

| Product | Visual Workflows | Open Source | ML / DS Focus | MLOps | Data Engineering | Git-Native | Self-Hosted |
|---------|------------------|-------------|---------------|-------|------------------|------------|-------------|
| **DataFlow Studio** | ✅ | ✅ | ✅ Core | V4 | V2+ | ✅ Planned | ✅ |
| n8n | ✅ | ✅ | ❌ | ❌ | Partial | Partial | ✅ |
| KNIME | ✅ | Partial | ✅ | Partial | ✅ | ❌ | ✅ |
| Dataiku | ✅ | ❌ | ✅ | ✅ | ✅ | Partial | ✅ |
| Azure ML Designer | ✅ | ❌ | ✅ | ✅ | Partial | ❌ | ❌ |
| Google Vertex Pipelines | Partial | Partial | ✅ | ✅ | ✅ | ✅ | ❌ |
| MLflow + Airflow | ❌ / Partial | ✅ | Partial | ✅ | ✅ | ✅ | ✅ |
| Kedro | Code-first | ✅ | ✅ | Partial | ✅ | ✅ | ✅ |
| Apache NiFi | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ✅ |

### 5.2 Positioning Map

```
                    High ML / DS Depth
                           │
         Dataiku ●         │         ● DataFlow Studio (target)
                           │
         KNIME ●           │
                           │
    ───────────────────────┼───────────────────────
    Closed                 │                    Open
                           │
              n8n ●        │    ● MLflow+Airflow
                           │
                           │         ● Kedro
                    Low ML / DS Depth
```

### 5.3 Competitive Advantages

| Advantage | Description |
|-----------|-------------|
| **Unified lifecycle** | Single canvas from CSV to monitoring (competitors split tools) |
| **OSS + visual** | KNIME/Dataiku trade-off: either visual or fully open |
| **Learner → production path** | No platform optimizes pedagogy → MLOps in one product narrative |
| **Modern web UX** | n8n-grade canvas; DS-specific node catalog |
| **Workflow-as-code** | Git-friendly exports (vs. proprietary binary projects) |

### 5.4 Competitive Risks

- **Dataiku** down-market packaging for academia
- **Databricks** absorbing orchestration via Lakeflow
- **n8n** community building ML nodes (good for ecosystem, competitive for mindshare)
- **Cloud hyperscalers** bundling designer UIs at marginal cost

**Strategy:** Own **education + open self-hosted mid-market** before enterprise feature parity battles.

---

## 6. Functional Requirements

Requirements use **MUST / SHOULD / MAY** (RFC 2119 style). IDs are stable for traceability.

### 6.1 Cross-Cutting (All Versions)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-CC-01 | Users MUST create, edit, save, duplicate, and delete workflows via UI | MUST |
| FR-CC-02 | Workflows MUST be serializable to versioned JSON/YAML | MUST |
| FR-CC-03 | Users MUST execute full or partial workflows (from selected node) | MUST |
| FR-CC-04 | System MUST show per-node status: pending, running, success, failed, skipped | MUST |
| FR-CC-05 | Users MUST inspect logs and downloadable artifacts per node | MUST |
| FR-CC-06 | System MUST validate graph topology before execution (acyclic where required, typed ports) | MUST |
| FR-CC-07 | Users MUST parameterize nodes via forms (no code required) | MUST |
| FR-CC-08 | System MUST support undo/redo on canvas | SHOULD |
| FR-CC-09 | Users MAY export execution reports (PDF/HTML) | SHOULD |
| FR-CC-10 | System MUST support project/workspace organization | MUST |

### 6.2 Version 1 — Visual Scikit-Learn Studio

#### 6.2.1 Data Sources

| ID | Node / Feature | Parameters | Output Artifact |
|----|----------------|------------|-----------------|
| FR-V1-DS-01 | CSV Loader | path/upload, delimiter, encoding, header row | `Dataset` (tabular) |
| FR-V1-DS-02 | Excel Loader | sheet name, range | `Dataset` |

#### 6.2.2 Data Cleaning

| ID | Node | Parameters |
|----|------|------------|
| FR-V1-CL-01 | Drop Missing Values | axis (row/col), how (any/all), subset columns |
| FR-V1-CL-02 | Fill Missing Values | strategy (mean/median/mode/constant), fill value |
| FR-V1-CL-03 | Remove Duplicates | subset columns, keep (first/last/false) |

#### 6.2.3 Transformations

| ID | Node | Parameters |
|----|------|------------|
| FR-V1-TR-01 | StandardScaler | with_mean, with_std, column selector |
| FR-V1-TR-02 | MinMaxScaler | feature_range, column selector |
| FR-V1-TR-03 | LabelEncoder | target column |
| FR-V1-TR-04 | OneHotEncoder | columns, drop, sparse output |
| FR-V1-TR-05 | Train/Test Split | test_size, random_state, stratify (classification) |

#### 6.2.4 Machine Learning — Classification

| ID | Algorithm | Key Parameters |
|----|-----------|----------------|
| FR-V1-ML-C-01 | Logistic Regression | C, penalty, max_iter |
| FR-V1-ML-C-02 | Decision Tree | max_depth, criterion |
| FR-V1-ML-C-03 | Random Forest | n_estimators, max_depth |
| FR-V1-ML-C-04 | SVM | C, kernel, gamma |
| FR-V1-ML-C-05 | KNN | n_neighbors, weights |
| FR-V1-ML-C-06 | Naive Bayes | variant (Gaussian/Multinomial/Bernoulli) |

#### 6.2.5 Machine Learning — Regression

| ID | Algorithm | Key Parameters |
|----|-----------|----------------|
| FR-V1-ML-R-01 | Linear Regression | fit_intercept |
| FR-V1-ML-R-02 | Decision Tree Regressor | max_depth |
| FR-V1-ML-R-03 | Random Forest Regressor | n_estimators |
| FR-V1-ML-R-04 | SVR | C, kernel, epsilon |

#### 6.2.6 Machine Learning — Clustering

| ID | Algorithm | Key Parameters |
|----|-----------|----------------|
| FR-V1-ML-U-01 | KMeans | n_clusters, init, n_init |
| FR-V1-ML-U-02 | DBSCAN | eps, min_samples |

#### 6.2.7 Evaluation — Classification

| ID | Metric / Output |
|----|-----------------|
| FR-V1-EV-C-01 | Accuracy |
| FR-V1-EV-C-02 | Precision (macro/micro/weighted) |
| FR-V1-EV-C-03 | Recall |
| FR-V1-EV-C-04 | F1 |
| FR-V1-EV-C-05 | Confusion Matrix (heatmap) |
| FR-V1-EV-C-06 | ROC Curve + AUC |

#### 6.2.8 Evaluation — Regression

| ID | Metric |
|----|--------|
| FR-V1-EV-R-01 | MAE |
| FR-V1-EV-R-02 | MSE |
| FR-V1-EV-R-03 | RMSE |
| FR-V1-EV-R-04 | R² |

#### 6.2.9 Visualization

| ID | Feature |
|----|---------|
| FR-V1-VIZ-01 | Chart nodes: bar, line, scatter, histogram |
| FR-V1-VIZ-02 | Model comparison view (metrics table + bar chart across models) |
| FR-V1-VIZ-03 | Dataset preview (schema, dtypes, head rows, missing %) |

#### 6.2.10 V1 Workflow Constraints

- Maximum recommended dataset size: **500 MB** / **2M rows** (single-machine pandas)
- Single-machine execution only
- No authentication required for local mode; optional basic auth for shared lab deployments

### 6.3 Version 2 — Data Engineering Layer

| ID | Domain | Requirements |
|----|--------|--------------|
| FR-V2-DS-01 | PostgreSQL | Connection profiles, SQL query or table select, incremental key |
| FR-V2-DS-02 | MySQL | Same as PostgreSQL |
| FR-V2-DS-03 | MongoDB | Collection query, projection |
| FR-V2-DS-04 | REST API | Method, headers, pagination, JSON flatten |
| FR-V2-ETL-01 | Extract node | Source abstraction |
| FR-V2-ETL-02 | Transform node | SQL expressions, column ops, joins |
| FR-V2-ETL-03 | Load node | Target table, write modes (append/overwrite/upsert) |
| FR-V2-DQ-01 | Schema validation | JSON Schema / pydantic-style column contracts |
| FR-V2-DQ-02 | Data quality rules | not_null, unique, range, regex, custom |
| FR-V2-SCH-01 | Scheduling | cron, interval, event trigger (file landing) |
| FR-V2-SCH-02 | Retry policies | max retries, backoff |
| FR-V2-LIN-01 | Lineage capture | source → transformation → sink graph |
| FR-V2-LIN-02 | Lineage UI | interactive DAG of datasets |

### 6.4 Version 3 — Big Data Platform

| ID | Domain | Requirements |
|----|--------|--------------|
| FR-V3-SPK-01 | Spark session node | master URL, app name, configs |
| FR-V3-SPK-02 | Spark SQL / DataFrame ops | select, filter, groupBy, join |
| FR-V3-STR-01 | Kafka consumer | topics, offset strategy |
| FR-V3-STR-02 | Kafka producer | topic, serialization |
| FR-V3-STR-03 | Stream processing | windowed aggregations (structured streaming) |
| FR-V3-DLK-01 | Data Lake read/write | S3/MinIO/ADLS paths, Parquet/Delta/Iceberg (phase within V3) |
| FR-V3-MON-01 | Pipeline monitoring | duration, row counts, SLA breaches |
| FR-V3-MON-02 | Alerting hooks | email, Slack, webhook |

### 6.5 Version 4 — Full MLOps Platform

| ID | Domain | Requirements |
|----|--------|--------------|
| FR-V4-MR-01 | Model registry | register, stage transitions (None/Staging/Production/Archived) |
| FR-V4-MR-02 | Model versioning | semantic versioning, artifact bundles (model + conda + requirements) |
| FR-V4-ET-01 | Experiment tracking | params, metrics, artifacts, compare runs |
| FR-V4-FS-01 | Feature store | offline feature tables, point-in-time joins (integration or native light store) |
| FR-V4-DEP-01 | FastAPI deployment | auto-generate inference API from trained model |
| FR-V4-DEP-02 | Docker | build & push image from workflow |
| FR-V4-DEP-03 | Kubernetes | deploy via manifest or Helm; HPA optional |
| FR-V4-MON-01 | Model monitoring | latency, throughput, error rate |
| FR-V4-MON-02 | Drift detection | data drift, prediction drift, alerts |
| FR-V4-MON-03 | Auto retraining | trigger on drift/schedule, champion/challenger |
| FR-V4-CLD-01 | AWS integration | S3, SageMaker optional, IAM roles |
| FR-V4-CLD-02 | Azure integration | Blob, Azure ML optional |
| FR-V4-CLD-03 | GCP integration | GCS, Vertex optional |

### 6.6 Node Type System (Meta-Requirements)

| Port Type | Description | Compatible With |
|-----------|-------------|-----------------|
| `Dataset` | Tabular in-memory or reference | Cleaning, Transform, ML (V1) |
| `DatasetRef` | Large / remote dataset pointer | Spark, DB (V2+) |
| `Model` | Serialized estimator | Evaluation, Deployment |
| `Metrics` | JSON metrics bundle | Visualization, Registry |
| `Report` | HTML/PDF artifact | Export |
| `Stream` | Kafka stream handle | V3 streaming nodes |

---

## 7. Non-Functional Requirements

### 7.1 Performance

| ID | Requirement | V1 Target | V3+ Target |
|----|-------------|-----------|------------|
| NFR-P-01 | Canvas UI interaction latency | < 100 ms | < 50 ms |
| NFR-P-02 | Workflow save time | < 2 s | < 1 s |
| NFR-P-03 | Node startup overhead (Python) | < 3 s per node | < 1 s (warm pool) |
| NFR-P-04 | Concurrent workflows per instance | 5 | 100+ (horizontal scale) |
| NFR-P-05 | API p95 latency (CRUD) | < 300 ms | < 150 ms |

### 7.2 Scalability

| ID | Requirement |
|----|-------------|
| NFR-S-01 | V1 executor MUST scale vertically (multi-core pandas where applicable) |
| NFR-S-02 | V3 MUST support Spark cluster mode (K8s, YARN, standalone) |
| NFR-S-03 | Metadata DB MUST support ≥ 10M execution records with partitioning/archival |
| NFR-S-04 | Artifact store MUST support object storage backends (MinIO, S3) |

### 7.3 Availability & Reliability

| ID | Requirement |
|----|-------------|
| NFR-A-01 | Production deployments SHOULD target 99.5% uptime (V4 enterprise) |
| NFR-A-02 | Execution engine MUST support checkpoint/resume from last successful node |
| NFR-A-03 | Scheduler MUST guarantee at-least-once execution with idempotent load nodes |
| NFR-A-04 | Zero data loss for committed lineage events |

### 7.4 Usability

| ID | Requirement |
|----|-------------|
| NFR-U-01 | New user MUST complete first classification workflow in < 45 min (guided tutorial) |
| NFR-U-02 | Every node MUST have inline documentation + sample workflow link |
| NFR-U-03 | Error messages MUST state: node name, cause, remediation |
| NFR-U-04 | UI MUST meet WCAG 2.1 AA for core flows |
| NFR-U-05 | i18n: English first; French SHOULD by V2 |

### 7.5 Maintainability

| ID | Requirement |
|----|-------------|
| NFR-M-01 | Node SDK documented; new node addable without core fork |
| NFR-M-02 | ≥ 80% unit test coverage on execution engine |
| NFR-M-03 | Integration tests per official node category |
| NFR-M-04 | ADRs (Architecture Decision Records) for major choices |

### 7.6 Portability

| ID | Requirement |
|----|-------------|
| NFR-PT-01 | Docker Compose single-command local start (V1) |
| NFR-PT-02 | Helm chart for K8s (V3+) |
| NFR-PT-03 | Support Linux amd64/arm64; Windows via WSL2/Docker |

### 7.7 Observability

| ID | Requirement |
|----|-------------|
| NFR-O-01 | Structured JSON logs with correlation IDs per execution |
| NFR-O-02 | OpenTelemetry traces for API and worker |
| NFR-O-03 | Prometheus metrics: queue depth, run duration, failure rate |
| NFR-O-04 | Grafana dashboard templates shipped |

---

## 8. System Architecture

### 8.1 High-Level Architecture (Target State V4)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT TIER                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐   │
│  │ Web App (React) │  │ CLI (optional)  │  │ Public REST / GraphQL API   │   │
│  └────────┬────────┘  └────────┬────────┘  └──────────────┬──────────────┘   │
└───────────┼─────────────────────┼──────────────────────────┼─────────────────┘
            │                     │                          │
            ▼                     ▼                          ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY / BFF                                  │
│         Auth (OIDC) │ Rate Limit │ Request Validation │ WebSocket            │
└──────────────────────────────────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                         CONTROL PLANE (Backend Services)                     │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐  │
│ │ Workflow Svc │ │ Execution Svc│ │ Scheduler    │ │ Lineage / Metadata   │  │
│ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────────────┘  │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐  │
│ │ Auth / RBAC  │ │ Model Reg.   │ │ Feature Store│ │ Integration Hub      │  │
│ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                            DATA PLANE (Workers)                              │
│ ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐    │
│ │ Python Executor │  │ Spark Executor  │  │ Deployment Worker (K8s/Docker)│  │
│ │ (scikit-learn)  │  │ (V3+)           │  │ (V4+)                         │  │
│ └─────────────────┘  └─────────────────┘  └─────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                            INFRASTRUCTURE                                    │
│ PostgreSQL │ Redis (queue) │ MinIO/S3 (artifacts) │ Kafka (V3+) │ K8s (V4+)  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Architectural Style

- **Modular monolith (V1–V2):** Faster iteration; clear module boundaries for later extraction
- **Service-oriented (V3–V4):** Extract scheduler, Spark gateway, model registry as services
- **Event-driven lineage:** Async events on node completion → lineage projector
- **Plugin architecture:** Nodes as registered Python entry points (V1) → containerized node packs (V4)

### 8.3 Core Domain Modules

| Module | Responsibility |
|--------|----------------|
| **Workflow** | CRUD, validation, versioning, import/export |
| **Canvas** | Graph model: nodes, edges, ports, groups |
| **Compiler** | DAG topological sort, execution plan, parallelism detection |
| **Executor** | Dispatch jobs, manage state machine, artifact I/O |
| **Node Runtime** | Load node class, inject inputs, capture outputs |
| **Artifact Store** | Content-addressed blobs, metadata index |
| **Credentials** | Encrypted connection strings (V2+) |
| **Scheduler** | Cron, triggers, backfill (V2+) |
| **Lineage** | OpenLineage-compatible events (V2+) |
| **MLOps** | Registry, experiments, monitoring agents (V4) |

### 8.4 Technology Stack (Recommended)

| Layer | V1 | V3+ Evolution |
|-------|-----|---------------|
| Frontend | React 18+, TypeScript, React Flow, Zustand, TanStack Query | Same + micro-frontends for MLOps console |
| API | FastAPI (Python 3.11+) | + gRPC internal for workers |
| Workers | Celery or ARQ + Redis | + Spark operator on K8s |
| ML | scikit-learn, pandas, numpy, matplotlib | + PySpark, mlflow |
| DB | PostgreSQL 15+ | + Timescale for metrics |
| Queue | Redis 7 | + Kafka for events |
| Storage | Local FS / MinIO | S3, Azure Blob, GCS |
| Auth | None → JWT | OIDC (Keycloak, Auth0) |
| IaC | Docker Compose | Terraform modules, Helm |

### 8.5 Deployment Topologies

| Topology | Audience | Components |
|----------|----------|------------|
| **Desktop** | Students | All-in-one Docker; embedded SQLite option |
| **Single Server** | SMB | Compose: API + worker + Postgres + MinIO |
| **Kubernetes** | Scale / Enterprise | Helm: API replicas, worker HPA, ingress, secrets operator |

---

## 9. Database Design

### 9.1 Entity-Relationship Overview

```
users ─────┬─────< workspace_members >───── workspaces
           │                                      │
           │                                      ├──< projects
           │                                      │       │
           │                                      │       └──< workflows
           │                                      │               ├──< workflow_versions
           │                                      │               └──< workflow_nodes / edges (JSONB)
           │
           └─────< executions ─────┬─────< node_executions
                                   │
                                   ├─────< artifacts
                                   ├─────< execution_logs
                                   └─────< metrics (V4)

credentials (V2+)          schedules (V2+)          lineage_events (V2+)
connections                model_registry (V4)     experiments (V4)
```

### 9.2 Core Tables (PostgreSQL)

#### `users`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| email | VARCHAR UNIQUE | |
| password_hash | VARCHAR | nullable if OIDC |
| display_name | VARCHAR | |
| created_at | TIMESTAMPTZ | |

#### `workspaces`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| name | VARCHAR | |
| slug | VARCHAR UNIQUE | |
| plan | ENUM | community, pro, enterprise |

#### `workflows`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| project_id | UUID FK | |
| name | VARCHAR | |
| description | TEXT | |
| status | ENUM | draft, published, archived |
| current_version_id | UUID FK | |

#### `workflow_versions`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| workflow_id | UUID FK | |
| version | INT | monotonic |
| graph | JSONB | nodes, edges, viewport |
| checksum | VARCHAR | SHA-256 of canonical graph |
| created_by | UUID FK | |
| created_at | TIMESTAMPTZ | |
| commit_message | TEXT | Git-like |

#### `executions`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| workflow_version_id | UUID FK | |
| status | ENUM | queued, running, success, failed, cancelled |
| trigger | ENUM | manual, schedule, api, retrain |
| started_at / finished_at | TIMESTAMPTZ | |
| environment_snapshot | JSONB | Python version, package lock |
| initiated_by | UUID FK | |

#### `node_executions`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| execution_id | UUID FK | |
| node_id | VARCHAR | canvas node id |
| node_type | VARCHAR | e.g. `sklearn.random_forest` |
| status | ENUM | |
| input_artifact_ids | UUID[] | |
| output_artifact_ids | UUID[] | |
| parameters | JSONB | resolved params |
| error | JSONB | stack, message |
| duration_ms | INT | |

#### `artifacts`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| execution_id | UUID FK | |
| kind | ENUM | dataset, model, metrics, plot, report |
| mime_type | VARCHAR | |
| storage_uri | VARCHAR | s3://, file:// |
| size_bytes | BIGINT | |
| schema_json | JSONB | column metadata for datasets |
| checksum | VARCHAR | |

#### `credentials` (V2+)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| workspace_id | UUID FK | |
| name | VARCHAR | |
| type | ENUM | postgres, mysql, mongo, api_key |
| encrypted_payload | BYTEA | AES-256-GCM |
| created_by | UUID FK | |

#### `schedules` (V2+)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| workflow_id | UUID FK | |
| cron_expression | VARCHAR | |
| timezone | VARCHAR | |
| enabled | BOOLEAN | |
| next_run_at | TIMESTAMPTZ | |

#### `lineage_events` (V2+)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| execution_id | UUID FK | |
| run_id | UUID | OpenLineage run id |
| event_type | VARCHAR | START, COMPLETE, FAIL |
| facets | JSONB | datasets, schema |

#### `model_registry` (V4)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| name | VARCHAR | |
| workspace_id | UUID FK | |
| latest_version | INT | |
| stage | ENUM | staging, production, archived |

#### `model_versions` (V4)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID PK | |
| model_id | UUID FK | |
| version | INT | |
| artifact_id | UUID FK | |
| metrics | JSONB | |
| params | JSONB | |
| signature | JSONB | input/output schema |

### 9.3 Indexing Strategy

- `executions(workflow_version_id, started_at DESC)` — history queries
- `node_executions(execution_id, node_id)` — per-run drill-down
- `artifacts(execution_id, kind)` — artifact browser
- `lineage_events(execution_id)` + GIN on `facets` — lineage search
- Partition `executions` by month when > 1M rows

### 9.4 JSONB Graph Schema (Canonical)

```json
{
  "version": "1.0",
  "nodes": [
    {
      "id": "node_1",
      "type": "data.csv_loader",
      "position": { "x": 0, "y": 0 },
      "parameters": { "delimiter": ",", "has_header": true }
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

---

## 10. Workflow Execution Engine Design

### 10.1 Execution Model

The engine treats a workflow as a **Directed Acyclic Graph (DAG)** where:

- **Nodes** are idempotent compute units (given frozen inputs + parameters)
- **Edges** bind output ports to input ports with type checking
- **Execution plan** is produced by topological sort + level-based parallelism

### 10.2 State Machine — Workflow Execution

```
QUEUED → RUNNING → { SUCCESS | FAILED | CANCELLED }
```

### 10.3 State Machine — Node Execution

```
PENDING → READY → RUNNING → { SUCCESS | FAILED | SKIPPED }
```

- **READY:** All upstream dependencies succeeded
- **SKIPPED:** Upstream optional branch not taken or user skip flag

### 10.4 Compilation Pipeline

```
Workflow Graph (JSON)
        │
        ▼
┌───────────────────┐
│ 1. Schema Validate│  port types, required params, known node types
└─────────┬─────────┘
          ▼
┌───────────────────┐
│ 2. DAG Build      │  detect cycles, unreachable nodes
└─────────┬─────────┘
          ▼
┌───────────────────┐
│ 3. Topological Sort│ execution layers (parallel groups)
└─────────┬─────────┘
          ▼
┌───────────────────┐
│ 4. Resource Plan  │  memory hints, Spark session reuse (V3)
└─────────┬─────────┘
          ▼
   Execution Plan (serialized)
```

### 10.5 Executor Components

| Component | Role |
|-----------|------|
| **Planner** | Graph → execution plan |
| **Dispatcher** | Enqueue node jobs to worker pool |
| **Worker** | Run node `execute(context)` in sandbox |
| **Artifact Manager** | Persist outputs; pass references downstream |
| **Cache Layer** | Optional: reuse node output if inputs+params hash match |
| **Checkpoint Store** | Resume from last successful node |

### 10.6 Node Runtime Contract (Python SDK)

```python
class BaseNode:
    metadata: NodeMetadata  # id, name, category, port schemas, param schema
    
    def validate(self, params: dict, inputs: dict) -> list[ValidationError]:
        ...
    
    def execute(self, context: ExecutionContext) -> NodeResult:
        """
        context.inputs: port_name -> Artifact (dataset path, model blob, etc.)
        context.params: resolved user parameters
        context.logger: structured logger
        context.temp_dir: scratch space
        returns: NodeResult(outputs={port: artifact}, metrics={})
        """
        ...
```

### 10.7 Data Passing Strategy

| Version | Strategy |
|---------|----------|
| V1 | In-process pandas DataFrames; pickle/joblib for models; spill to disk > 100MB |
| V2 | DatasetRef for DB extracts; chunked reads |
| V3 | Spark DataFrames; avoid collect() unless evaluation node |
| V4 | Model artifacts → registry URI; features → store URI |

### 10.8 Parallelism Rules

- Independent nodes in same topological layer MAY run concurrently
- Nodes sharing Python GIL-heavy CPU: limit workers to `CPU - 1`
- Spark/Kafka nodes: dedicated executor pool (V3+)
- Global workflow concurrency limit per workspace (fair scheduling)

### 10.9 Failure Handling

| Scenario | Behavior |
|----------|----------|
| Node exception | Mark node FAILED; propagate to dependents (skip or fail based on policy) |
| Worker crash | Requeue node execution (at-least-once); idempotent nodes required for loads |
| User cancel | SIGTERM worker; status CANCELLED |
| Partial rerun | Invalidate downstream cache from changed node |

### 10.10 Security Sandbox (Workers)

- Subprocess isolation per node (V1)
- Container-per-execution (V4 enterprise option)
- No arbitrary network from nodes unless allowlisted integration
- Secrets injected at runtime from vault, never logged

---

## 11. Frontend Architecture

### 11.1 Application Structure

```
apps/web/
├── src/
│   ├── app/                 # routing, layout, providers
│   ├── features/
│   │   ├── canvas/          # React Flow, node palette, edge validation
│   │   ├── editor/          # parameter forms (JSON Schema driven)
│   │   ├── executions/      # run panel, logs, previews
│   │   ├── lineage/         # V2+ graph viewer
│   │   ├── mlops/           # V4 registry, monitoring dashboards
│   │   └── settings/
│   ├── components/          # design system
│   ├── hooks/
│   ├── api/                 # generated OpenAPI client
│   └── stores/              # Zustand: canvas state, UI preferences
```

### 11.2 Canvas UX Requirements

| Feature | Implementation |
|---------|----------------|
| Drag-and-drop nodes | React Flow custom nodes |
| Port type validation | On connect: color + reject invalid |
| Minimap & zoom | React Flow built-in |
| Node search palette | Cmd+K fuzzy search |
| Parameter panel | React Hook Form + Zod from node JSON Schema |
| Live execution overlay | Node border color by status; WebSocket updates |
| Dataset preview | Virtualized table (TanStack Table) |

### 11.3 State Management

| State | Store | Persistence |
|-------|-------|-------------|
| Canvas graph | Zustand + immer | Debounced API save |
| Execution view | TanStack Query | Server state |
| User preferences | localStorage | Client only |
| Undo/redo | Command stack in Zustand | Session |

### 11.4 Design System

- **Tokens:** spacing, typography, semantic colors (success/warn/error/running)
- **Components:** shadcn/ui or equivalent; accessible form controls
- **Theming:** light/dark; high contrast mode
- **Icons:** per node category (data, transform, ml, eval, viz)

### 11.5 Real-Time Updates

- WebSocket channel: `execution:{id}` → node status, log tail, progress %
- Fallback: polling every 2s if WebSocket unavailable

### 11.6 Performance

- Virtualize node palette (100+ node types by V4)
- Lazy-load heavy preview data
- Web Workers for graph validation (large workflows)

---

## 12. Backend Architecture

### 12.1 Service Layers (V1 Monolith Modules)

```
api/
├── routers/
│   ├── workflows.py
│   ├── executions.py
│   ├── artifacts.py
│   ├── nodes.py          # node catalog registry
│   └── auth.py           # V2+
├── services/
│   ├── workflow_service.py
│   ├── execution_service.py
│   ├── compiler.py
│   └── scheduler_service.py  # V2+
├── workers/
│   ├── celery_app.py
│   └── tasks.py
├── nodes/                # built-in node implementations
│   ├── data/
│   ├── cleaning/
│   ├── transform/
│   ├── ml/
│   └── eval/
├── core/
│   ├── config.py
│   ├── security.py
│   └── database.py
└── models/               # SQLAlchemy / SQLModel
```

### 12.2 Node Registry

- Nodes registered via entry point `dataflow.nodes` or YAML manifest
- Catalog API returns: type, label, category, icon, schema, docs URL
- Version pinning per workflow (`engine_version`, `node_pack_version`)

### 12.3 Background Jobs

| Job Type | Queue | Worker |
|----------|-------|--------|
| Execute workflow | `executions` | Python executor |
| Scheduled run | `scheduler` | Scheduler service enqueues |
| Spark job | `spark` | V3 Spark gateway |
| Deploy model | `deploy` | V4 K8s agent |
| Retrain | `mlops` | V4 pipeline |

### 12.4 Integration Points

| System | Pattern |
|--------|---------|
| PostgreSQL / MySQL | SQLAlchemy connections via credentials service |
| MongoDB | pymongo |
| S3 / MinIO | boto3, aioboto3 async |
| MLflow | Optional sync for experiments (V4) |
| OpenLineage | HTTP emitter on node complete (V2) |

### 12.5 API ↔ Worker Communication

- API creates `execution` record → pushes job ID to Redis
- Worker claims job → updates `node_executions` incrementally
- Large artifacts written to object store; DB stores URI only

---

## 13. Security Requirements

### 13.1 Authentication & Authorization

| ID | Requirement | Version |
|----|-------------|---------|
| SEC-01 | JWT/OAuth2 OIDC for multi-user deployments | V2 |
| SEC-02 | RBAC roles: Viewer, Editor, Admin, Executor | V2 |
| SEC-03 | Workspace isolation for all resources | V2 |
| SEC-04 | SSO (SAML/OIDC) for Enterprise | V4 |
| SEC-05 | API keys with scoped permissions | V2 |

### 13.2 Data Protection

| ID | Requirement |
|----|-------------|
| SEC-10 | TLS 1.2+ for all external traffic |
| SEC-11 | Encryption at rest for credentials (AES-256-GCM) |
| SEC-12 | Encryption at rest for artifacts (SSE-S3 or disk encryption) |
| SEC-13 | PII detection hook node (optional, V2+) |
| SEC-14 | GDPR: export & delete user data endpoints |

### 13.3 Execution Security

| ID | Requirement |
|----|-------------|
| SEC-20 | Sandboxed node execution; no host filesystem escape |
| SEC-21 | Secret redaction in logs |
| SEC-22 | Network policies: deny-by-default egress from workers |
| SEC-23 | Container image scanning in CI |
| SEC-24 | SBOM published per release |

### 13.4 Compliance Roadmap

| Standard | Target |
|----------|--------|
| OWASP ASVS Level 2 | V2 |
| SOC 2 Type I readiness | V4 Enterprise |
| HIPAA BAA (cloud partner) | Future |

### 13.5 Audit

- Immutable audit log: login, workflow publish, credential access, model stage change
- Retention configurable (90 days default; 7 years enterprise)

---

## 14. API Design

### 14.1 API Principles

- RESTful resources + OpenAPI 3.1 spec
- Version prefix: `/api/v1/`
- Pagination: cursor-based for executions
- Idempotency-Key header for run creation
- RFC 7807 Problem Details for errors

### 14.2 Core Endpoints (V1)

#### Workflows
| Method | Path | Description |
|--------|------|-------------|
| GET | `/workflows` | List workflows |
| POST | `/workflows` | Create workflow |
| GET | `/workflows/{id}` | Get workflow + current graph |
| PATCH | `/workflows/{id}` | Update metadata |
| POST | `/workflows/{id}/versions` | Save new graph version |
| GET | `/workflows/{id}/versions` | List versions |
| POST | `/workflows/{id}/export` | Export YAML/JSON |
| POST | `/workflows/import` | Import |

#### Executions
| Method | Path | Description |
|--------|------|-------------|
| POST | `/workflows/{id}/execute` | Start execution |
| GET | `/executions/{id}` | Status + node states |
| POST | `/executions/{id}/cancel` | Cancel |
| GET | `/executions/{id}/logs` | Aggregated logs |
| GET | `/node-executions/{id}/artifacts` | List artifacts |
| GET | `/artifacts/{id}/download` | Presigned URL |

#### Node Catalog
| Method | Path | Description |
|--------|------|-------------|
| GET | `/nodes` | List available node types |
| GET | `/nodes/{type}/schema` | Parameter JSON Schema |

### 14.3 V2 Additions

| Method | Path | Description |
|--------|------|-------------|
| CRUD | `/credentials` | Connection management |
| CRUD | `/schedules` | Cron schedules |
| GET | `/lineage/{execution_id}` | Lineage graph |
| POST | `/data-quality/validate` | Ad-hoc validation |

### 14.4 V4 Additions

| Method | Path | Description |
|--------|------|-------------|
| CRUD | `/models` | Model registry |
| POST | `/models/{id}/versions/{v}/stage` | Promote stage |
| GET | `/experiments` | Compare runs |
| POST | `/deployments` | Trigger deployment |
| GET | `/monitoring/drift` | Drift status |

### 14.5 WebSocket Events

```json
{
  "event": "node.status_changed",
  "execution_id": "uuid",
  "node_id": "node_3",
  "status": "running",
  "timestamp": "2026-06-04T12:00:00Z"
}
```

### 14.6 Example: Execute Workflow Request

```json
POST /api/v1/workflows/3fa85f64-5717-4562-b3fc-2c963f66afa6/execute
{
  "version_id": "optional-uuid",
  "from_node_id": null,
  "parameters_override": {},
  "environment": "default"
}
```

---

## 15. Version-by-Version Roadmap

### 15.1 Timeline Overview (36 Months)

```
2026 Q2-Q4          2027 Q1-Q3           2028 Q1-Q3           2028 Q4-2029
│ V1 Alpha/Beta/GA │ V2 Alpha → GA      │ V3 Alpha → GA      │ V4 Alpha → GA
└──────────────────┴────────────────────┴────────────────────┴─────────────────
```

### 15.2 Version 1 — Visual Scikit-Learn Studio

**Theme:** *Learn ML visually on tabular data*

#### Scope Summary
| Category | Deliverables |
|----------|--------------|
| Data | CSV, Excel |
| Cleaning | Drop/fill missing, dedupe |
| Transform | Scalers, encoders, train/test split |
| ML | 6 classifiers, 4 regressors, 2 clusterers |
| Eval | Full classification & regression metrics + ROC |
| Viz | Charts, model comparison, dataset preview |

#### Milestones

| Phase | Duration | Deliverables |
|-------|----------|--------------|
| **V1.0 Alpha** | Month 1–3 | Canvas MVP, 10 core nodes, local executor, CSV pipeline |
| **V1.1 Beta** | Month 4–6 | Full algorithm catalog, evaluation & viz, tutorial flows |
| **V1.2 GA** | Month 7–9 | Polish, docs, template gallery, Docker release, community launch |

#### Engineering Deliverables
- [ ] React Flow canvas with 30+ nodes
- [ ] FastAPI backend + PostgreSQL
- [ ] Python execution engine (single machine)
- [ ] Artifact storage (local + MinIO)
- [ ] 5 tutorial workflows + educator guide
- [ ] Public GitHub repo + Apache 2.0 license

#### V1 Definition of Done
- User completes Titanic-like classification workflow end-to-end without docs
- Model comparison shows ≥ 3 models side-by-side
- Execution reproducible with same `random_state`

---

### 15.3 Version 2 — Data Engineering Layer

**Theme:** *From datasets to dependable pipelines*

#### Scope Additions
| Category | Deliverables |
|----------|--------------|
| Sources | PostgreSQL, MySQL, MongoDB, REST APIs |
| ETL | Extract, Transform, Load nodes |
| Quality | Schema validation, rule engine |
| Ops | Cron scheduling, retries |
| Lineage | Dataset origins, transformation history UI |

#### Milestones

| Phase | Duration | Deliverables |
|-------|----------|--------------|
| **V2.0 Alpha** | Month 10–12 | DB connectors, credentials, SQL transform |
| **V2.1 Beta** | Month 13–15 | ETL templates, data quality nodes |
| **V2.2 GA** | Month 16–18 | Scheduler, lineage graph, auth/RBAC |

#### Engineering Deliverables
- [ ] Credentials vault
- [ ] Scheduler service + UI
- [ ] OpenLineage integration
- [ ] Lineage visualization page
- [ ] Incremental extract for RDBMS

#### V2 Definition of Done
- Nightly scheduled workflow: PostgreSQL → validate → load warehouse table
- Lineage UI shows full path for any output dataset

---

### 15.4 Version 3 — Big Data Platform

**Theme:** *Scale out with Spark and streaming*

#### Scope Additions
| Category | Deliverables |
|----------|--------------|
| Compute | Apache Spark (batch + structured streaming) |
| Streaming | Apache Kafka consumer/producer |
| Storage | Data Lake (S3/MinIO, Parquet) |
| Analytics | Large-scale joins, aggregations |
| Monitoring | Pipeline duration, volume, SLA alerts |

#### Milestones

| Phase | Duration | Deliverables |
|-------|----------|--------------|
| **V3.0 Alpha** | Month 19–21 | Spark session node, batch transforms |
| **V3.1 Beta** | Month 22–24 | Kafka ingest, windowed aggregations |
| **V3.2 GA** | Month 25–27 | Data Lake I/O, Helm chart, monitoring dashboards |

#### Engineering Deliverables
- [ ] Spark gateway service (K8s or standalone cluster)
- [ ] Kafka connector nodes
- [ ] Data Lake read/write (Parquet minimum)
- [ ] Prometheus + Grafana templates
- [ ] Worker autoscaling on K8s

#### V3 Definition of Done
- 100GB batch aggregation completes on 5-node Spark cluster
- Kafka → Spark streaming → lake pipeline with alert on lag > threshold

---

### 15.5 Version 4 — Full MLOps Platform

**Theme:** *Ship, monitor, and govern models in production*

#### Scope Additions
| Category | Deliverables |
|----------|--------------|
| Registry | Model registry + versioning |
| Experiments | Tracking, comparison |
| Features | Feature store (native or Feast integration) |
| Deploy | FastAPI, Docker, Kubernetes |
| Monitor | Performance, drift, auto-retrain |
| Cloud | AWS, Azure, GCP connectors |

#### Milestones

| Phase | Duration | Deliverables |
|-------|----------|--------------|
| **V4.0 Alpha** | Month 28–30 | Model registry, MLflow sync, FastAPI deploy |
| **V4.1 Beta** | Month 31–33 | K8s operator, drift detection, monitoring UI |
| **V4.2 GA** | Month 34–36 | Auto-retrain, cloud IAM, enterprise SSO, GA |

#### Engineering Deliverables
- [ ] Model registry service
- [ ] Deployment worker (Docker + K8s)
- [ ] Drift detection (Evidently or custom)
- [ ] Auto-retraining workflow templates
- [ ] AWS/Azure/GCP credential integrations
- [ ] Enterprise support portal

#### V4 Definition of Done
- Model promoted from experiment → staging → production on K8s
- Drift alert triggers retrain workflow and registers new version

---

### 15.6 Cross-Version Dependencies

```
V1 (Core Platform)
 └── V2 requires: artifact refs, credentials, scheduler infrastructure
      └── V3 requires: K8s deployment, object storage at scale, worker pools
           └── V4 requires: model artifacts, experiment metadata, production ingress
```

### 15.7 Team Scaling Recommendation

| Period | Team Size | Roles |
|--------|-----------|-------|
| V1 | 4–6 | 2 FE, 2 BE/ML, 1 PM/design, 1 DevRel |
| V2 | 8–10 | +DE, +SRE |
| V3 | 12–15 | +Spark, +K8s |
| V4 | 15–20 | +MLOps, +Enterprise eng |

---

## 16. Risks and Challenges

### 16.1 Risk Register

| ID | Risk | Impact | Likelihood | Mitigation |
|----|------|--------|------------|------------|
| R-01 | Scope creep across DS/DE/MLOps | High | High | Strict version gates; plugin model |
| R-02 | Performance limits of pandas (V1) | Medium | High | Clear limits; DatasetRef in V2 |
| R-03 | Spark/K8s operational complexity | High | Medium | Opinionated Helm; managed cloud guides |
| R-04 | Community fragmentation (node quality) | Medium | Medium | Certified node pack; review process |
| R-05 | Incumbent pricing wars | Medium | Medium | Education + OSS moat |
| R-06 | Security incident in multi-tenant cloud | High | Low | Sandboxing; pen tests; bug bounty |
| R-07 | Key contributor burnout | High | Medium | Maintainer fund; modular ownership |
| R-08 | License contamination | Medium | Low | Apache 2.0; FOSSA scanning |
| R-09 | GPU / deep learning expectations | Medium | High | Clear roadmap messaging; Phase 2 |
| R-10 | Enterprise support burden pre-revenue | Medium | Medium | Delay enterprise SLAs until V4 beta |

### 16.2 Technical Challenges

| Challenge | Description | Approach |
|-----------|-------------|----------|
| **Typed port graph** | ML pipelines have heterogeneous types | Strong port schema registry |
| **Large artifact shuffling** | Passing GB datasets between nodes | Content-addressed storage; refs not copies |
| **Reproducibility** | Random seeds, library versions | Lock files per execution snapshot |
| **Lineage at scale** | Millions of events | Event streaming + OLAP projection |
| **Unified UX** | V1 simple vs V4 complex | Progressive disclosure + persona-based templates |

### 16.3 Product Challenges

- Balancing **no-code** purity vs **power-user** escape hatches
- International expansion (docs, UI) without diluting velocity
- Cloud-hosted offering vs **open core** perception

---

## 17. Monetization Strategy

### 17.1 Business Model: Open Core

| Tier | Price | Audience | Includes |
|------|-------|----------|----------|
| **Community** | Free (self-hosted) | All | V1–V3 OSS features, community support |
| **Pro Cloud** | $29–99 / user / month | SMB teams | Managed hosting, schedules, 50GB storage |
| **Enterprise** | Custom ($50k+ ARR) | Regulated / large | SSO, RBAC, audit, HA, SLA, air-gapped |
| **Academy** | Free / sponsored | Education | Templates, bulk seats, grading API |

### 17.2 Revenue Streams

1. **Cloud SaaS** — primary recurring revenue (Pro tier)
2. **Enterprise licenses** — annual contract + support
3. **Certified node marketplace** — revenue share with partners (V3+)
4. **Training & certification** — "DataFlow Certified Engineer"
5. **Professional services** — implementation, custom nodes (limited)

### 17.3 Pricing Principles

- **Never paywall V1 education features** — growth engine
- **Gate governance & scale** — SSO, lineage export, multi-cluster, drift ML
- **Transparent pricing page** — no sales-call wall for Pro

### 17.4 Unit Economics Targets (Year 3)

| Metric | Target |
|--------|--------|
| Cloud gross margin | 65%+ |
| CAC payback | < 12 months (Pro) |
| Net revenue retention (Enterprise) | 120%+ |
| Free → Pro conversion | 3–5% of active workspaces |

---

## 18. Open Source Strategy

### 18.1 License & Governance

| Element | Decision |
|---------|----------|
| License | **Apache License 2.0** |
| CLA | DCO (Developer Certificate of Origin) — lightweight |
| Governance | BDFL → steering committee when > 50 contributors |
| Trademark | "DataFlow Studio" protected; plugins use descriptive naming |

### 18.2 Repository Structure

```
github.com/dataflow-studio/
├── studio/              # main monorepo (UI + API + engine)
├── node-sdk/            # Python SDK for custom nodes
├── helm-charts/         # K8s deployment
├── docs/                # documentation site source
├── examples/            # workflow templates
└── .github/             # templates, CI, SECURITY.md
```

### 18.3 Open vs. Commercial Feature Boundary

| Open Source (OSS) | Commercial (Enterprise / Cloud) |
|-------------------|-----------------------------------|
| Canvas, core nodes V1–V3 | Advanced drift ML models |
| Self-hosted executor | Managed cloud infra |
| Community node SDK | SSO/SAML, advanced RBAC |
| Basic scheduling | Multi-region HA, 99.9% SLA |
| MLflow export | Native feature store HA |
| Basic lineage | Lineage export to Collibra/Alation |

### 18.4 Community Building

| Initiative | Timeline |
|------------|----------|
| Public roadmap (GitHub Projects) | V1 alpha |
| Good first issue labels | V1 alpha |
| Monthly community calls | V1 beta |
| Hackathons (university partners) | V1 GA |
| Node contributor certification | V2 |
| Annual DataFlowCon | V3 |

### 18.5 Sustainability

- **OpenCollective / GitHub Sponsors** for maintainer stipends
- **NEAR foundation / CNCF sandbox** application (V2)
- Enterprise revenue funds 60%+ of core team salaries

---

## 19. Future Expansion Opportunities

### 19.1 Phase 5+ Capabilities (Post-36 Months)

| Area | Opportunity |
|------|-------------|
| **Deep Learning** | PyTorch/TensorFlow nodes; GPU scheduling; vision/NLP templates |
| **LLM Workflows** | Prompt chains, RAG ingestion, evaluation nodes |
| **AutoML** | Hyperparameter search, AutoSklearn integration |
| **Real-time ML** | Online learning, feature streaming |
| **Data Catalog** | Integration with DataHub, Amundsen |
| **Collaboration 2.0** | Real-time multi-user canvas (CRDT) |
| **Mobile** | Execution monitoring app |
| **Industry packs** | Healthcare (FHIR), finance (FIX), retail |

### 19.2 Integration Ecosystem

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   dbt       │     │  Airbyte    │     │  Great Exp. │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           ▼
                  ┌─────────────────┐
                  │ DataFlow Studio │
                  └─────────────────┘
                           │
       ┌───────────────────┼───────────────────┐
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   MLflow    │     │   Feast     │     │  Kubeflow   │
└─────────────┘     └─────────────┘     └─────────────┘
```

### 19.3 Geographic Expansion

- **EU:** GDPR-first hosting (Frankfurt)
- **APAC:** Partnerships with regional cloud providers
- **Localization:** French, Spanish, German, Japanese

### 19.4 Standards Alignment

| Standard | Purpose |
|----------|---------|
| OpenLineage | Lineage interoperability |
| ONNX | Model exchange |
| PMML | Legacy scoring |
| CRISP-DM | Template alignment for education |
| OECD AI | Governance documentation |

### 19.5 Success Vision (Year 5)

DataFlow Studio becomes the **default teaching and small-team production layer** for data workflows globally—quoted alongside Jupyter for learning and Airflow for ops, but **unifying both in one visual, open, Git-native experience**.

---

## Appendix A — Glossary

| Term | Definition |
|------|------------|
| **Node** | Atomic operation unit on the canvas |
| **Workflow** | Directed graph of nodes representing a pipeline |
| **Execution** | Single run of a workflow version |
| **Artifact** | Persistent output (dataset, model, chart) |
| **Lineage** | Provenance graph of datasets across transformations |
| **Control Plane** | API services managing metadata and orchestration |
| **Data Plane** | Workers executing compute |

## Appendix B — Reference Workflow (V1 Classification)

```
[CSV Loader] → [Drop Missing] → [Train/Test Split]
                                      ├→ [Random Forest] → [Predict] → [F1 + ROC]
                                      └→ [Logistic Regression] → [Predict] → [F1 + ROC]
                                                      ↓
                                            [Model Comparison]
```

## Appendix C — Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-06-04 | Product & Architecture | Initial master PRD |

---

*End of Document*
