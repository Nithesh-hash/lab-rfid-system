# Smart Autonomous Laboratory Equipment Issue & Return Station

RFID-based adaptive inventory control — Phase 1 web application (no hardware required yet).

See **ARCHITECTURE.md** for the full system design, database schema, API design, and roadmap.

This has been built and smoke-tested end-to-end: student registration, RFID tag binding,
lab entry, equipment issue, duplicate-issue rejection, return, duplicate-return rejection,
and the inventory sync check all work correctly against a real PostgreSQL database.

## Quick start

### 1. Database

Install PostgreSQL, then:

```bash
createdb lab_rfid
psql -d lab_rfid -f backend/src/db/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set DATABASE_URL to your Postgres connection string, set a real JWT_SECRET
npm install
npm run seed      # creates admin/admin123 + 5 sample equipment items
npm run dev        # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:4000`, so just open http://localhost:5173.

### 4. Try it

- Log in as admin (`admin` / `admin123`).
- Register a student on the **Students** page.
- Bind an RFID tag to that student on the **RFID Registration** page (e.g. `STU-RFID-1001`).
- Log out, log in as that student.
- On the student dashboard: scan the student tag (lab entry), then issue/return equipment
  using one of the seeded equipment tags (`EQ-RFID-001` through `EQ-RFID-005`).

Try issuing the same equipment tag twice in a row — the state machine will reject the second
attempt with a 409 error. That's Novelty 2 (autonomous state transitions) working.

## What's simulated vs. real

- **Real:** the entire backend logic — state machine, transaction validation, RFID binding
  registry, overdue sweep job, sync-consistency checks, REST API, database schema.
- **Simulated (Phase 1 only):** RFID scanning is a text input instead of a physical RC522
  reader. In Phase 2, the ESP32 posts to the exact same `/api/rfid/*`, `/api/issue`, and
  `/api/return` endpoints — no backend changes needed, only a text-input-to-hardware swap
  on the frontend/kiosk side.

## Project structure

```
lab-rfid-system/
├── ARCHITECTURE.md     ← full design doc: architecture, DB schema, API, roadmap
├── backend/            ← Node.js + Express + PostgreSQL REST API
└── frontend/           ← React (Vite) student portal + admin dashboard
```
