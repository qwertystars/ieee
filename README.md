# Disaster Situational Awareness & Response Platform

Real-time situational awareness and response coordination for urban flooding (v1 demo
region: **Rivertown**). Monorepo: FastAPI backend + async Kafka worker + React/Vite
frontend on PostgreSQL/PostGIS with Apache AGE, TimescaleDB, and h3 extensions.

See [`DESIGN.md`](./DESIGN.md) for the frozen interface contract.

## Quick start (Docker)

```bash
cp .env.example .env
docker compose up --build
```

Services:
- **db** — PostgreSQL 16 + PostGIS + AGE + TimescaleDB + h3 on `localhost:5432`
- **backend** — FastAPI on http://localhost:8000 (docs at `/docs`, health at `/healthz`)
- **worker** — aiokafka consumer for normalized observations
- **frontend** — Vite dev server on http://localhost:5173
- **redis** — token denylist, rate limiting, caching
- **redpanda** — Kafka-compatible event streaming
- **minio** — S3-compatible object storage for model weights
- **ollama** — local LLM inference (llama3.1:8b)

The backend runs `alembic upgrade head` on start to create all tables and the PostGIS
extension. Seed the demo scenario after the stack is up:

```bash
docker compose exec backend python -m app.seed.seed_demo
```

## Deploying to a VM

The quick start above is a development stack (Vite dev server, internal ports
published, demo users). For a real server use the hardened single-VM stack —
Caddy with automatic HTTPS, only ports 80/443 exposed, production config
validation, no demo users:

```bash
scripts/vm/init_env.sh https://resq.example.org   # writes .env with fresh secrets; then set MINIO_IMAGE in it
docker compose up -d --build                      # uses docker-compose.prod.yml via .env
```

Full procedure, first-admin creation, backups and upgrades: [docs/DEPLOY_VM.md](docs/DEPLOY_VM.md).

## Quick start (local dev)

Prerequisites: PostgreSQL 16 with PostGIS at `localhost:5432` (db: `resqnet`,
user: `resqnet`, pw: `resqnet123`).

```bash
# Bootstrap Python venv + npm deps
make bootstrap

# Run migrations
make migrate

# Seed demo data
make seed

# Start backend (terminal 1)
cd backend && source .venv/bin/activate && uvicorn app.main:app --reload

# Start frontend (terminal 2)
cd frontend && npm run dev
```

Or use the Makefile shortcuts:

```bash
make verify   # migrate + seed + test + build in sequence
make demo     # run the Phase 1 demo script
```

## Demo logins

Password `demo1234` for all accounts. Org ID: `org_demo`.

| Email | Role | Capabilities |
|---|---|---|
| `admin@demo.disaster` | admin | Full access, emergency overrides, audit |
| `emergency_manager@demo.disaster` | emergency_manager | Approve alerts, dispatch tasks, sensitive data |
| `responder_coordinator@demo.disaster` | responder_coordinator | Dispatch tasks, operational data |
| `field_responder@demo.disaster` | field_responder | Task execution, exact rescue locations |
| `shelter_manager@demo.disaster` | shelter_manager | Shelter ops, assigned-person info |
| `viewer@demo.disaster` | viewer | Ward-level aggregation only, no PII |

## Testing

```bash
# Backend tests (491 tests)
cd backend && .venv/bin/python -m pytest tests/ -q

# Frontend tests (45 tests)
cd frontend && npm run test

# Lint and typecheck (if tools installed)
make lint
make typecheck
```

## Architecture

```mermaid
flowchart TB
    UI["Unified dashboard<br/>React · Vite · MapLibre PWA"]
    OUTBOX["Encrypted IndexedDB outbox<br/>Offline mutation queue"]
    API["FastAPI backend<br/>JWT · RBAC · ABAC · PII redaction"]
    DB[("PostgreSQL<br/>PostGIS · AGE · TimescaleDB · h3")]
    REDIS["Redis<br/>Revocation · realtime fanout"]
    S3["MinIO<br/>S3 object storage"]
    RAW["Redpanda / Kafka<br/>observations.raw"]
    PIPE["Benthos<br/>Normalize · deduplicate · route"]
    NORMALIZED["Redpanda / Kafka<br/>observations.normalized"]
    WORKER["Async Kafka worker<br/>aiokafka ConsumerManager"]
    MODELS["Manifest-bound ONNX serving"]
    TWIN["Rescue-ball digital twin"]

    UI -->|REST + WebSocket| API
    UI <--> OUTBOX
    OUTBOX -->|Reconnect and synchronize| API
    API <--> DB
    API <--> REDIS
    API <--> S3
    API --> MODELS
    API -->|Scenario controls| TWIN
    API -->|Ingestion| RAW
    TWIN -->|Kafka transport| RAW
    TWIN -.->|Explicit development DB transport| DB
    RAW --> PIPE
    PIPE --> NORMALIZED
    NORMALIZED --> WORKER
    WORKER -->|Persist observations| DB

    subgraph FIELD["Field services and hardware"]
        PHONE["Flutter mesh app<br/>BLE relay observations"]
        MESH["BLE localization service<br/>Mesh sync + route WebSocket"]
        THERMAL["Thermal ingestion service<br/>Detection events"]
        CONTROLLER["Phone controller page<br/>Bluetooth gamepad"]
        DRONE["ESP32 drone firmware"]
        PHONE -->|Mesh table sync| MESH
        CONTROLLER -->|WiFi commands| DRONE
    end

    UI <-->|Health + route updates| MESH
    UI -->|Poll detections| THERMAL
    UI -->|Open or embed| CONTROLLER
```

### Backend layout

```
backend/app/
  api/routes/    — FastAPI route handlers (auth, observations, alerts, tasks, simulator, ...)
  auth/          — JWT, RBAC (6 roles), ABAC engine, emergency overrides
  middleware/    — request_id, org_context (server-side org_id), error_handler
  lib/           — ulid, time, audit (hash-chained), privacy (progressive precision)
  models/        — SQLAlchemy ORM (observation, entities, hypotheses, scenarios, events)
  simulator/     — rescue-ball digital twin, fault injection, simulation engine
  perception/    — ML model serving (ONNX), SAR flood mapping, damage assessment, NLP
  fusion/        — confidence vectors, freshness decay, reliability, calibration, world state
  knowledge/     — Apache AGE temporal crisis knowledge graph
  ingestion/     — CAP, SensorThings, OGC Features, STAC, HDX adapters + federation
  streaming/     — Kafka producer + consumer
  seed/          — demo scenario data (Rivertown cyclone-flood)
```

### Frontend layout

```
frontend/
  public/        — manifest.json, service worker (sw.js), icons
  src/
    lib/outbox.ts     — IndexedDB outbox with conflict-aware replay
    components/       — MapView, dashboards, forms
    pages/           — command center, field responder, shelter manager
```

## Key features

- **Alert-to-task loop**: draft alerts from sensors/simulators, human approval, task dispatch
- **Rescue-ball simulator**: deterministic digital twin with 10 fault injection types
- **Progressive precision**: same entity serialized differently per viewer role
- **Offline-first PWA**: service worker caching + IndexedDB outbox with conflict resolution
- **Hash-chained audit**: tamper-evident event log with `prev_hash`/`hash` chain
- **Capabilities endpoint**: `GET /api/capabilities` reports runtime feature availability
- **Graceful degradation**: every external dependency has a fallback path

## Field modules and hardware

The **Dashboard** (`/dashboard`) is the unified command center. It shows mesh
signals, thermal candidates and drone controls together, with embedded workspaces
for the situation map, survivor map, planning/dispatch, digital twin, field work,
AI hypotheses and audit. Field feeds are independent of the incident backend and
show disconnected states when their services are unavailable. Detailed field
panels are hidden from the viewer role; the standalone field services still need
server-side authentication/tenancy before deployment.

The app opens the dashboard at `/` or `/dashboard`; `/preview` redirects there.
Production builds send signed-out users to `/login`. During local development
with `VITE_LOCAL_DEMO_LOGIN=true`, the app uses a real seeded admin session and
field panels connect to their configured services without a manual login screen;
no sample data is substituted for missing feeds. Incident tools show backend
failures when that service is unavailable. Backend authentication remains
enforced for live incident APIs, and detailed field feeds require an operational
user outside the local development session.

The dashboard also includes a **Route sandbox**: a 15×15 editable demonstration
grid with fire, flood and collapse obstacles, endpoints and geometry-only shortest
paths. It does not run the trained PyTorch model or recommend operational routes.

Start the BLE service on port 8001 as described below. Start thermal ingestion
with `uvicorn thermal_server:app --host 0.0.0.0 --port 8765` from
`modules/route_engine/`. Configure frontend endpoints with
`VITE_MESH_API_BASE`, `VITE_THERMAL_API_BASE`, and `VITE_DRONE_URL`
(default drone URL: `http://192.168.4.1/`). The drone controls can open in a new
tab or, over HTTP, inside the dashboard. The phone must join the ESP32 WiFi.

For a lightweight local field-service environment, use uv:

```bash
uv venv backend/.venv --python 3.11
uv pip install --python backend/.venv/bin/python fastapi uvicorn pydantic httpx pytest
cd modules
../backend/.venv/bin/python -m uvicorn ble_localization.main:app --host 127.0.0.1 --port 8001
# In another terminal, from the repository root:
cd modules/route_engine
../../backend/.venv/bin/python -m uvicorn thermal_server:app --host 127.0.0.1 --port 8765
```

These dependencies support mesh sync and thermal event ingestion. The complete
local dashboard now runs against PostgreSQL and the backend; see
[Local dashboard](docs/LOCAL_DASHBOARD.md) for startup, development sessions and
real-service verification. Install `websockets` as well for live BLE updates.
The BLE prediction endpoints return 503 if their optional ML dependencies are
missing. Start the mesh service on a reachable LAN interface when connecting real
phones, and build the Flutter app with
`flutter run --dart-define=MESH_API_BASE=http://YOUR_SERVER_IP:8001`.
The mobile app no longer defaults to a teammate's hardcoded server IP.

The thermal panel displays detection events, not video or GPS positions. The mesh
path is the service's reported relay path, not the desktop AI engine's optimized
route. That engine and the desktop thermal analysis tools still need web adapters.

Beyond the platform, the repo carries the field team's modules and the drone firmware:

- [`modules/`](modules/README.md) holds the BLE mesh localization service, the Flutter mesh app,
  the AI route engine and thermal drone server, and thermal image analysis. The mesh
  service feeds the frontend's **Rescue** page (`/rescue`).
- [`hardware/drone/`](hardware/drone) is the ESP32 flight controller (PlatformIO). Build it with
  `cd hardware/drone && pio run -e flight`, or `-e esc_test` for the ESC bench tool.

## Documentation

| Document | Description |
|---|---|
| [docs/PHASE1_DEMO.md](docs/PHASE1_DEMO.md) | Step-by-step demo walkthrough |
| [docs/SIMULATOR.md](docs/SIMULATOR.md) | Rescue-ball simulator usage and fault injection |
| [docs/OFFLINE_OPERATION.md](docs/OFFLINE_OPERATION.md) | PWA, service worker, IndexedDB outbox |
| [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md) | Auth, RBAC, ABAC, tenancy, PII redaction |
| [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | Blockers, disclaimers, activation steps |
| [docs/offline-prep.md](docs/offline-prep.md) | Offline pre-deployment preparation |
| [docs/db-extensions.md](docs/db-extensions.md) | PostgreSQL extension coexistence notes |
| [DESIGN.md](DESIGN.md) | Frozen interface contract |

## Make targets

| Target | Description |
|---|---|
| `make bootstrap` | Install Python deps + npm deps |
| `make migrate` | Run `alembic upgrade head` |
| `make seed` | Seed demo data (Rivertown scenario) |
| `make test` | Run pytest (skips pre-existing broken test) |
| `make build` | Build frontend (`npm run build`) |
| `make demo` | Run the Phase 1 demo script |
| `make verify` | migrate + seed + test + build in sequence |
| `make docker-up` | Start full Docker stack |
| `make docker-up-full` | Start stack with observability (Prometheus + Grafana) |

## Environment

See [`.env.example`](.env.example) for all configuration variables. Key settings:

- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — must be 32+ chars outside development
- `CORS_ORIGINS` — comma-separated origins or `*` for dev
- `OLLAMA_BASE_URL` — local LLM endpoint
- `PMTILES_PATH` — offline basemap tiles
- `KAFKA_BOOTSTRAP_SERVERS` — event streaming broker
- `OTEL_EXPORTER` — set to `none` to disable, or OTLP endpoint
- `VITE_MESH_API_BASE` — BLE mesh localization service for the Rescue page (default `http://<host>:8001`)
