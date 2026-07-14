# Smart Autonomous Laboratory Equipment Issue & Return Station
### RFID-Based Adaptive Inventory Control — System Architecture

---

## 1. System Architecture

```
┌──────────────────────┐        ┌──────────────────────┐        ┌──────────────────────┐
│   ESP32 + RC522       │  HTTP  │   Node.js / Express   │  SQL   │   PostgreSQL          │
│  (Student & Equipment │ ─────► │   REST API Server     │ ─────► │   Database            │
│   RFID scanning)      │        │  (State Machine +     │        │  (Students, Equipment,│
│                        │        │   Validation Engine)  │        │   Transactions, etc.) │
└──────────────────────┘        └──────────┬───────────┘        └──────────────────────┘
                                             │
                                             │ REST (JSON)
                                             ▼
                                  ┌──────────────────────┐
                                  │   React.js Frontend   │
                                  │  Student Portal +      │
                                  │  Admin Dashboard       │
                                  └──────────────────────┘
```

**Why this shape matters for the patent claim:** the novelty isn't "a website that talks to a database" — it's that the *backend enforces a hardware-triggered state machine* that no human can bypass. The ESP32 is a dumb sensor; all validation, conflict-detection, and state transition logic lives in one place (`services/stateMachine.js`), which is what you'll want to describe in the patent's technical claims.

---

## 2. Folder Structure

```
lab-rfid-system/
├── ARCHITECTURE.md
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js                 # Express app entry point
│       ├── db/
│       │   ├── pool.js               # PostgreSQL connection pool
│       │   └── schema.sql            # Full DB schema (DDL)
│       ├── middleware/
│       │   ├── auth.js               # JWT auth guard (student/admin)
│       │   └── errorHandler.js
│       ├── services/
│       │   ├── stateMachine.js       # ★ NOVELTY 2 — equipment state transitions
│       │   ├── syncGuard.js          # ★ NOVELTY 3 — inconsistency detection
│       │   └── overdueJob.js         # Scheduled job: ISSUED → OVERDUE
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── studentController.js
│       │   ├── equipmentController.js
│       │   ├── transactionController.js
│       │   ├── rfidController.js     # ★ NOVELTY 1 — RFID binding logic
│       │   └── adminController.js
│       ├── routes/
│       │   └── *.routes.js
│       └── utils/
│           └── asyncHandler.js
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/client.js              # fetch wrapper
        ├── styles/theme.css
        ├── components/
        │   ├── Sidebar.jsx
        │   └── StatusBadge.jsx
        └── pages/
            ├── Login.jsx
            ├── student/
            │   ├── StudentDashboard.jsx
            │   ├── EquipmentAvailability.jsx
            │   ├── BorrowedEquipment.jsx
            │   └── History.jsx
            └── admin/
                ├── AdminDashboard.jsx
                ├── EquipmentManagement.jsx
                ├── StudentTracking.jsx
                ├── TransactionMonitoring.jsx
                └── RFIDRegistration.jsx
```

---

## 3. Database Schema (ER Design)

**Entities:** `Students`, `Admins`, `Equipment`, `RFID_Mapping`, `Lab_Entry`, `Reservations`, `Transactions`

```
Students ──1:N── Lab_Entry
Students ──1:N── Transactions
Students ──1:N── Reservations
Equipment ──1:N── Transactions
Equipment ──1:N── Reservations
RFID_Mapping ──1:1── Students   (via rfid_tag_id)
RFID_Mapping ──1:1── Equipment  (via rfid_tag_id)
```

**Why a separate `RFID_Mapping` table (not just a column on Students/Equipment):**
This is deliberate, and it's part of Novelty 3. RFID tags get reassigned (lost cards, damaged equipment tags). By keeping tag→entity binding in its own audit-logged table, the system can detect **duplicate tag registration** (two entities claiming the same physical tag) — a real failure mode with cheap RFID hardware — before it corrupts a transaction. See `schema.sql` below for the full DDL, including this constraint.

Full DDL, indexes, and enum types are in `backend/src/db/schema.sql`.

---

## 4. API Design

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/student/login` | POST | Student portal login |
| `/api/auth/admin/login` | POST | Admin login |
| `/api/rfid/student-scan` | POST | ESP32 → identifies student, opens/confirms Lab_Entry |
| `/api/rfid/equipment-scan` | POST | ESP32 → looks up equipment by tag, returns current state |
| `/api/issue` | POST | Validates + creates Transaction (state machine gate) |
| `/api/return` | POST | Validates + closes Transaction (state machine gate) |
| `/api/equipment` | GET/POST | List / add equipment (admin) |
| `/api/equipment/:id` | GET/PUT/DELETE | Manage a single equipment record |
| `/api/students` | GET/POST | List / register students + assign RFID |
| `/api/transactions` | GET | All transactions (filterable by status/student/equipment) |
| `/api/transactions/overdue` | GET | Currently overdue transactions |
| `/api/admin/stats` | GET | Dashboard summary (available/issued/overdue counts) |
| `/api/rfid/register` | POST | Admin binds a raw RFID tag to a student or equipment record |

**ESP32 → server flow (Phase 2):**
1. Student taps card at lab entry reader → ESP32 does `POST /api/rfid/student-scan { "rfid_tag_id": "..." }` → server opens a `Lab_Entry` row.
2. At the issue/return kiosk, ESP32 reads student card, then equipment tag, and calls `POST /api/issue` or `POST /api/return` with both tag IDs. The server — not the ESP32 — decides validity. This is important for your patent claims: **all business logic and validation is centralized server-side**, so the embedded device stays simple and dumb, and the "intelligence" is claimable as a distinct software module.

---

## 5. Novel Features → Where They Live in Code

| Novelty | Implementation |
|---|---|
| **1. RFID-based temporary ownership binding** | `Transactions` row = `(student_id, equipment_id, due_date)` triple, created only through `rfidController.issue()`, never editable directly |
| **2. Autonomous state transitions** | `services/stateMachine.js` — a single function `transition(equipmentId, event)` is the *only* place equipment status changes. Rejects illegal transitions (double-issue, return-without-issue, etc.) |
| **3. Self-synchronizing inventory** | `services/syncGuard.js` — runs consistency checks (available count vs. active transaction count) on every issue/return and exposes `/api/admin/sync-check` for a manual audit; flags mismatches instead of silently trusting the DB |

---

## 6. Development Roadmap

- **Phase 1 (Days 1–4): Web app, no hardware.** Full REST API + PostgreSQL + React dashboards. Simulate RFID scans via a text input (typing a tag ID) instead of a physical reader — this is what's scaffolded below.
- **Phase 2 (Day 5): ESP32 + RC522 integration.** Arduino sketch reads tag UID, POSTs to `/api/rfid/*` over Wi-Fi. Swap the "simulated scan" input for real hardware — no API changes needed.
- **Phase 3 (Day 6): End-to-end testing.** Real issue/return cycles, overdue job, duplicate-tag edge cases.
- **Phase 4 (Day 7): Patent documentation.** Use this architecture doc + the state machine diagram as the basis for your technical disclosure / claims drafting.

---

## 7. What's built below (Phase 1 scaffold)

A working Node/Express + PostgreSQL backend implementing the full schema, state machine, and all API routes, plus a React frontend (student portal + admin dashboard) that talks to it. RFID scans are simulated via a text field so you can test the entire flow today, and swapping in the real ESP32 later requires zero backend changes.
