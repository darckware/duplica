# Duplica

![License](https://img.shields.io/badge/license-MIT-green)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-FF4154?logo=reactquery&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

Web-based system for managing institutional copy/print requests: from the request made by a school or unit (administrative headquarters, department, etc.) to confirmed delivery — with a complete status history, digital signature of whoever picked up the copies, monthly paper-consumption consolidation, and notification via WhatsApp.

Frontend in React 19 + TypeScript, in-house backend in Python/FastAPI + PostgreSQL. Interface 100% in Portuguese (pt-BR), no i18n.

## Features

**Requests**
- Complete status-based lifecycle (Received → In production → Ready → Delivered, or Canceled), with an auditable history per phase and order validation on the backend.
- Automatic calculation of printed sides and sheets consumed — shown alongside the ream estimate (accounts for single-sided/double-sided printing) — a unique code generated on the server, priority (Normal/Urgent/Institutional), and full print specification (paper, staple, layout, color).
- Separate lookup screen from the add/edit screen (same form, full-screen), with a sortable-column table, filter by date range/text, and a clear-filters button.
- Delivery confirmation in a full-screen flow (no longer a modal, so the buttons don't get hidden behind the virtual keyboard on small screens), with a request summary, **digital signature** — captured on a canvas, no external dependency — and the name of whoever picked up the copies.
- Status sharing via **WhatsApp**: one click opens a conversation with the requester with the status message already filled in, signed with the name of whoever is sending it (an institutional number shared by multiple operators).
- Print/PDF-ready reports (native browser printing, no PDF library).

**Dashboard and reports**
- Separate metrics for printed sides vs. sheets of paper consumed vs. estimated reams.
- Ranking of locations by paper consumption and by printed sides, monthly consolidation, latest requests.
- "Sync" button for manual data refresh and a toggle for automatic refresh (every 30s), available in the account menu.

**Records**
- Locations (schools and departments), with a server-generated code, activation/deactivation, and deletion protection when there are already requests linked to them.
- People (requesters) per location, with registration ID and phone number, under its own permission (`managePeople`, decoupled from location management).
- Users with profile photo upload (with a fallback to initials if the image fails to load).
- **Configurable access profiles** — role-based permissions (Admin/Manager/Operator/Viewer) editable on-screen, not hardcoded; the Admin profile is protected and cannot be changed by anyone, not even another Admin.

**Printer fleet**
- Network printer discovery via SNMP v2c (CIDR-based scanning, with configurable exclusions and concurrency limits) and manual registration for devices that don't respond to discovery.
- Continuous supply monitoring (toner, ink, drum, waste collector, kits) via Printer-MIB, with level-threshold alerts and reading history.
- Dedicated worker (`print_fleet_worker`), no exposed port, consuming a durable queue in PostgreSQL — it doesn't send print jobs, only discovers and monitors. Deployment guide in `docs/PARQUE_IMPRESSAO_OPERACAO.md`.

**Platform**
- JWT authentication (bcrypt) with login by username or email, login rate limiting, persistent session ("stay logged in").
- Audit log of every mutation on requests, with filters (action, date range, search), sortable columns, and automatic purge after 60 days.
- Authenticated "About" panel, with the application version, Git revision, and the database (Alembic) revision applied at runtime.
- Light/dark/system theme.

## Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19 · Vite 6 · TypeScript (strict) · TanStack Query · React Hook Form + Zod · Radix UI · Tailwind CSS |
| Backend | FastAPI · SQLAlchemy 2.0 (async) · Alembic · PostgreSQL 16 · python-jose (JWT) · passlib/bcrypt · slowapi (rate limiting) |
| Tests | Vitest + Testing Library (frontend, mocked API) · Playwright (E2E) · Storybook |
| Deploy | Docker (single image, frontend bundled into the backend) · Docker Compose |

## Architecture

Organized **by business domain** on both sides, not by file type:

```
src/
├── app/                      # app shell: login, sidebar, theme, AppShell
├── features/
│   ├── requests/              # requests — types, rules, repository, queries, UI
│   ├── units/                 # locations
│   ├── people/                 # people
│   ├── users/                 # users and access profiles
│   ├── reports/                # dashboard and consolidations
│   └── audit/                  # audit log
└── shared/                    # base UI (Radix), api client, utils

backend/app/
├── core/                      # config, security, permissions, print rules, auditing
├── db/models/                  # SQLAlchemy — one module per domain
├── schemas/                    # Pydantic — input/output contracts
└── api/routes/                 # one router per domain, each under require_permission(...)
```

Each frontend domain follows the same shape: `types.ts` (types), `model/rules.ts` (pure rules, tested in isolation), `api/repository.ts` (HTTP calls, snake_case ↔ camelCase mapping), `model/queries.ts` (TanStack Query hooks), and `ui/<Domain>View.tsx` (presentation component, with no network logic of its own).

Full technical documentation — architecture decisions, contracts, and history — in [`docs/SPEC.md`](docs/SPEC.md).

## How to run

### Dev mode (fast iteration, native)

```bash
cp .env.example .env   # fill in POSTGRES_PASSWORD and JWT_SECRET
./scripts/dev.sh       # Postgres (Docker) + backend (venv, --reload) + frontend (Vite, HMR)
```

- Frontend: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:8010`
- `./scripts/dev.sh stop` / `stop --all` / `status` to control the services.

Manual step-by-step (what the script automates), in case you prefer to run each piece by hand:

```bash
# 1. Database
docker compose up -d postgres

# 2. Backend
cd backend
python3.11 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/alembic upgrade head
.venv/bin/python -m app.db.seed      # demo data (idempotent)
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8010

# 3. Frontend
npm install
npm run dev
```

### Production mode (containerized)

```bash
./scripts/pro.sh
```

Builds a single Docker image (static frontend served by the backend itself), applies the migrations, and brings everything up via Docker Compose at `http://127.0.0.1:8010`. `GET /api/v1/health` exposes the running image's `version` and `git_sha`, to confirm that what's live matches the expected commit.

## Tests

```bash
npm test         # Vitest (jsdom + Storybook/Chromium) — mocked API, no backend needed
npm run build    # typecheck (tsc --noEmit) + production build
npm run test:e2e # Playwright, against an isolated Postgres/backend (own port)
npm run storybook # component catalog from src/shared/ui/ (port 6006)
```

```bash
cd backend && PYTHONPATH=. .venv/bin/pytest   # pytest coverage still minimal (system version route)
```

The backend doesn't have a comprehensive `pytest` suite yet (just `backend/tests/test_system_version.py`); validation of the other routes is still manual, via `curl` (see `docs/SPEC.md` §13).

## Demo credentials

> ⚠️ This is **seed** data (`backend/app/db/seed.py`), intended for local/demo environments. Change the passwords before any use with real data.

Login accepts either username or email, in the same field.

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `admin123` |
| Administrator | `ti` | `ti12345` |
| Manager | `gerente` | `gerente123` |
| Operator | `operador` | `operador123` |
| Viewer | `consulta` | `consulta123` |

## License

[MIT](LICENSE) — open source: it may be used, modified, and redistributed, including
commercially, provided the copyright notice is kept.
