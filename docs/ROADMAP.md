# DataFlow Studio — Progressive Roadmap

**Source:** [DATAFLOW_STUDIO_CAHIER_DES_CHARGES.md](./DATAFLOW_STUDIO_CAHIER_DES_CHARGES.md)  
**Purpose:** Know what you’re building, in what order, without guilt.  
**Legend:** `[x]` done · `[~]` partial · `[ ]` not started

---

## How to use this list

1. **One phase at a time** — finish Alpha before chasing V4.
2. **Check boxes when it works end-to-end** (canvas → save → run → result), not when the file exists.
3. **Weekly goal:** pick **1–3 items** from the current phase only.
4. **Demo path:** after each phase, run one “Titanic-like” workflow without reading docs.

---

## You are here (June 2026)

> **Phase:** V1.0 Alpha → finishing core platform + exposing hidden sklearn nodes  
> **Reality:** Strong foundation (auth, canvas, executor, Telegram). Many sklearn nodes exist in `apps/api/app/nodes/` but are **not wired** to the catalog/registry yet.

| Area | Status |
|------|--------|
| Platform shell | `[~]` |
| Canvas editor | `[~]` |
| Classification ML path | `[~]` |
| Full sklearn catalog (cahier des charges) | `[ ]` |
| V1.1 tutorials & polish | `[ ]` |
| V2+ | `[ ]` |

---

# V1 — Visual Scikit-Learn Studio (Months 0–9)

## V1.0 Alpha — “It runs” (Months 1–3)

### A. Core platform (cross-cutting)

| ID | Task | Status |
|----|------|--------|
| FR-CC-10 | Auth (register / login / JWT) | `[x]` |
| FR-CC-10 | Projects & workflows CRUD | `[x]` |
| FR-CC-01 | Canvas: add, connect, move, delete nodes | `[x]` |
| FR-CC-01 | Canvas: multi-select, duplicate, pan (trackpad) | `[x]` |
| FR-CC-02 | Save / load versioned graph JSON | `[x]` |
| FR-CC-02 | Import / export workflow file | `[x]` |
| FR-CC-06 | Graph validation (ports, cycles, triggers) | `[x]` |
| FR-CC-03 | Execute full workflow | `[x]` |
| FR-CC-04 | Per-node status on canvas | `[x]` |
| FR-CC-05 | Activity log + node result panel | `[~]` |
| FR-CC-05 | Download trained model artifact | `[~]` |
| FR-CC-07 | Node parameter forms | `[~]` |
| FR-CC-03 | Partial run (from selected node) | `[ ]` |
| FR-CC-08 | Undo / redo on canvas | `[ ]` |
| — | Docker Compose one-command start | `[x]` |
| — | Telegram trigger + CSV ingest (bonus) | `[x]` |

**Alpha exit criteria:** CSV → clean → split → train (1 model) → metric → table, saved and reloaded.

---

### B. Data sources

| ID | Node | Backend | Catalog/UI | Status |
|----|------|---------|------------|--------|
| FR-V1-DS-01 | CSV Upload (file + Telegram ingest) | `[x]` | `[x]` | `[x]` |
| FR-V1-DS-02 | Excel Upload | `[x]` file exists | `[ ]` | `[ ]` wire registry + catalog + form |

---

### C. Data cleaning

| ID | Node | Backend | Catalog/UI | Status |
|----|------|---------|------------|--------|
| FR-V1-CL-01 | Drop Missing Values | `[x]` | `[x]` | `[x]` |
| FR-V1-CL-02 | Fill Missing Values | `[x]` | `[x]` | `[x]` |
| FR-V1-CL-03 | Remove Duplicates | `[x]` file exists | `[ ]` | `[ ]` wire + column subset params |

---

### D. Transformations

| ID | Node | Backend | Catalog/UI | Status |
|----|------|---------|------------|--------|
| FR-V1-TR-01 | StandardScaler | `[x]` | `[x]` | `[~]` add column selector |
| FR-V1-TR-02 | MinMaxScaler | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-TR-03 | LabelEncoder | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-TR-04 | OneHotEncoder | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-TR-05 | Train/Test Split | `[x]` | `[x]` | `[~]` stratify option |

---

### E. Machine learning — Classification (6 algorithms)

| ID | Algorithm | Backend | Catalog/UI | Status |
|----|-----------|---------|------------|--------|
| FR-V1-ML-C-01 | Logistic Regression | `[x]` | `[x]` | `[x]` |
| FR-V1-ML-C-02 | Decision Tree | `[x]` | `[x]` | `[x]` |
| FR-V1-ML-C-03 | Random Forest | `[x]` | `[x]` | `[x]` |
| FR-V1-ML-C-04 | SVM | `[x]` | `[x]` | `[x]` |
| FR-V1-ML-C-05 | KNN | `[x]` | `[x]` | `[x]` |
| FR-V1-ML-C-06 | Naive Bayes (Gaussian / Multinomial / Bernoulli) | `[x]` file exists | `[ ]` | `[ ]` |
| — | Predict node | `[x]` | `[x]` | `[~]` multi-model columns |

---

### F. Machine learning — Regression (4 algorithms)

| ID | Algorithm | Backend | Catalog/UI | Status |
|----|-----------|---------|------------|--------|
| FR-V1-ML-R-01 | Linear Regression | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-ML-R-02 | Decision Tree Regressor | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-ML-R-03 | Random Forest Regressor | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-ML-R-04 | SVR | `[x]` file exists | `[ ]` | `[ ]` |
| — | Regression metrics path (split → model → MAE/MSE/RMSE/R²) | `[ ]` | `[ ]` | `[ ]` |

---

### G. Machine learning — Clustering (2 algorithms)

| ID | Algorithm | Backend | Catalog/UI | Status |
|----|-----------|---------|------------|--------|
| FR-V1-ML-U-01 | KMeans | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-ML-U-02 | DBSCAN | `[x]` file exists | `[ ]` | `[ ]` |
| — | Clustering viz (scatter colored by cluster) | `[ ]` | `[ ]` | `[ ]` |

---

### H. Evaluation — Classification

| ID | Metric / output | Backend | Catalog/UI | Status |
|----|-----------------|---------|------------|--------|
| FR-V1-EV-C-01 | Accuracy | `[x]` | `[x]` | `[x]` |
| FR-V1-EV-C-02 | Precision | `[x]` | `[x]` | `[~]` macro/micro/weighted |
| FR-V1-EV-C-03 | Recall | `[x]` | `[x]` | `[x]` |
| FR-V1-EV-C-04 | F1 | `[x]` | `[x]` | `[x]` |
| FR-V1-EV-C-05 | Confusion Matrix (heatmap) | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-EV-C-06 | ROC Curve + AUC | `[x]` file exists | `[ ]` | `[ ]` |

---

### I. Evaluation — Regression

| ID | Metric | Backend | Catalog/UI | Status |
|----|--------|---------|------------|--------|
| FR-V1-EV-R-01 | MAE | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-EV-R-02 | MSE | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-EV-R-03 | RMSE | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-EV-R-04 | R² | `[x]` file exists | `[ ]` | `[ ]` |

---

### J. Visualization

| ID | Feature | Backend | Catalog/UI | Status |
|----|---------|---------|------------|--------|
| FR-V1-VIZ-03 | Dataset preview / profiler | `[x]` | `[x]` | `[x]` |
| FR-V1-VIZ-02 | Model comparison table | `[x]` | `[x]` | `[~]` + bar chart |
| — | Correlation matrix | `[x]` file exists | `[ ]` | `[ ]` |
| — | Feature importance | `[x]` file exists | `[ ]` | `[ ]` |
| — | Model comparison chart node | `[x]` file exists | `[ ]` | `[ ]` |
| FR-V1-VIZ-01 | Chart nodes: bar, line, scatter, histogram | `[ ]` | `[ ]` | `[ ]` |

---

### K. V1.0 Alpha — suggested build order (your next sprints)

Do these in order; each sprint should end with a working demo.

#### Sprint 1 — “Wire the hidden nodes” (fast wins)
- [ ] Register all existing node modules in `apps/api/app/engine/registry.py`
- [ ] Add every node to `packages/shared/node-catalog.v1.json`
- [ ] Expose in web palette (`dynamic-ports`, validation, icons)
- [ ] Smoke-test: one workflow per category (classify, regress, cluster)

#### Sprint 2 — “Complete the sklearn surface”
- [ ] Naive Bayes variant parameter (Gaussian / Multinomial / Bernoulli)
- [ ] Encoder & scaler column selectors in parameter forms
- [ ] Train/test split: stratify toggle
- [ ] Confusion matrix + ROC in result panel (charts)

#### Sprint 3 — “Regression & clustering paths”
- [ ] End-to-end regression template workflow
- [ ] End-to-end clustering template workflow
- [ ] Eval nodes accept regression `split` + `model` ports consistently

#### Sprint 4 — “Alpha polish”
- [ ] Partial execution (run from selected node)
- [ ] Richer node docs tooltip (NFR-U-02)
- [ ] Fix any save/run edge cases
- [ ] **Alpha demo:** Titanic-like classification, 3 models compared

---

## V1.1 Beta — “Full catalog + learn” (Months 4–6)

| Task | Status |
|------|--------|
| 30+ nodes visible and documented in palette | `[ ]` |
| 5 tutorial workflows (classification, regression, clustering, preprocessing, Telegram) | `[ ]` |
| Educator guide (assignments, export metrics) | `[ ]` |
| Chart nodes: bar, line, scatter, histogram | `[ ]` |
| Model comparison bar chart in UI | `[ ]` |
| Parameter locking for assignments (educator mode) | `[ ]` |
| Execution history page (`/workflows/[id]/runs`) complete | `[~]` |
| Reproducibility: `random_state` on all stochastic nodes | `[~]` |
| Web: node inline help + link to tutorial | `[ ]` |

**Beta exit criteria:** New user completes first classification workflow in < 45 min with tutorial.

---

## V1.2 GA — “Ship V1” (Months 7–9)

| Task | Status |
|------|--------|
| Undo / redo (FR-CC-08) | `[ ]` |
| Export execution report PDF/HTML (FR-CC-09) | `[ ]` |
| Template gallery in app | `[ ]` |
| Public docs site / README quickstart | `[ ]` |
| Apache 2.0 license + CONTRIBUTING | `[ ]` |
| ≥ 80% test coverage on execution engine (NFR-M-02) | `[ ]` |
| Integration test per node category | `[ ]` |
| WCAG basics on core flows | `[ ]` |
| Community launch (GitHub, demo video) | `[ ]` |

**V1 Definition of Done (from cahier des charges):**
- [ ] Titanic-like workflow end-to-end without docs
- [ ] ≥ 3 models side-by-side in comparison
- [ ] Same `random_state` → reproducible metrics

---

# V2 — Data Engineering Layer (Months 10–18)

**Theme:** *Dependable pipelines — databases, ETL, scheduling, lineage*

## V2.0 Alpha (Months 10–12)
- [ ] Credentials vault (encrypted connections)
- [ ] PostgreSQL source node (FR-V2-DS-01)
- [ ] MySQL source node (FR-V2-DS-02)
- [ ] SQL transform node (FR-V2-ETL-02)
- [ ] Load node — append/overwrite (FR-V2-ETL-03)

## V2.1 Beta (Months 13–15)
- [ ] MongoDB connector (FR-V2-DS-03)
- [ ] REST API extractor (FR-V2-DS-04)
- [ ] Schema validation (FR-V2-DQ-01)
- [ ] Data quality rules engine (FR-V2-DQ-02)
- [ ] ETL workflow templates

## V2.2 GA (Months 16–18)
- [ ] Cron / interval scheduler (FR-V2-SCH-01)
- [ ] Retry policies (FR-V2-SCH-02)
- [ ] OpenLineage events (FR-V2-LIN-01)
- [ ] Lineage UI page (FR-V2-LIN-02)
- [ ] Auth / RBAC for teams
- [ ] French UI (NFR-U-05 SHOULD)

**V2 exit criteria:** Nightly PostgreSQL → validate → warehouse load, lineage visible.

---

# V3 — Big Data Platform (Months 19–27)

**Theme:** *Spark, Kafka, data lake, scale*

## V3.0 Alpha
- [ ] Spark session node
- [ ] Spark SQL / DataFrame transforms
- [ ] Worker pool on Kubernetes

## V3.1 Beta
- [ ] Kafka consumer / producer nodes
- [ ] Structured streaming windows
- [ ] Pipeline monitoring (duration, row counts)

## V3.2 GA
- [ ] Data Lake read/write (Parquet, S3/MinIO)
- [ ] Helm chart
- [ ] Prometheus + Grafana dashboards
- [ ] Alerting (email, Slack, webhook)

**V3 exit criteria:** 100GB Spark batch + Kafka → lake pipeline with lag alert.

---

# V4 — Full MLOps Platform (Months 28–36)

**Theme:** *Registry, deploy, monitor, cloud*

## V4.0 Alpha
- [ ] Model registry + stages
- [ ] MLflow experiment sync
- [ ] FastAPI auto-deploy from model node

## V4.1 Beta
- [ ] Docker image build from workflow
- [ ] Kubernetes deployment
- [ ] Drift detection (data + prediction)
- [ ] Monitoring UI (latency, errors)

## V4.2 GA
- [ ] Auto-retraining on drift/schedule
- [ ] Feature store (native or Feast)
- [ ] AWS / Azure / GCP integrations
- [ ] Enterprise SSO
- [ ] Champion/challenger promotion

**V4 exit criteria:** Model promoted staging → production on K8s; drift triggers retrain.

---

# Appendix — Full scikit-learn checklist (V1 scope)

Use this as a single-page “algorithm bingo card.”

## Classification
- [x] LogisticRegression
- [x] DecisionTreeClassifier
- [x] RandomForestClassifier
- [x] SVC
- [x] KNeighborsClassifier
- [ ] GaussianNB / MultinomialNB / BernoulliNB

## Regression
- [ ] LinearRegression
- [ ] DecisionTreeRegressor
- [ ] RandomForestRegressor
- [ ] SVR

## Clustering
- [ ] KMeans
- [ ] DBSCAN

## Preprocessing (sklearn transformers)
- [x] StandardScaler
- [ ] MinMaxScaler
- [ ] LabelEncoder
- [ ] OneHotEncoder
- [x] train_test_split (node)

## Metrics — classification
- [x] accuracy
- [x] precision
- [x] recall
- [x] f1
- [ ] confusion_matrix (+ heatmap UI)
- [ ] roc_curve (+ AUC UI)

## Metrics — regression
- [ ] mean_absolute_error
- [ ] mean_squared_error
- [ ] root_mean_squared_error
- [ ] r2_score

---

# Suggested weekly rhythm (anti-guilt)

| Day | Focus |
|-----|--------|
| **Mon** | Pick 1–3 checkboxes from current sprint |
| **Tue–Thu** | Build + run one demo workflow |
| **Fri** | Check boxes only for what **runs end-to-end**; note blockers |
| **Weekend** | Optional — only if you’re vibing |

**Rule:** If it’s not in the current phase, write it down and **don’t build it yet**.

---

*Last updated: June 2026 — adjust checkboxes as you ship.*
