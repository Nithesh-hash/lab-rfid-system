-- ============================================================
-- Smart Autonomous Laboratory Equipment Issue & Return Station
-- PostgreSQL Schema
-- ============================================================

DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS reservations CASCADE;
DROP TABLE IF EXISTS lab_entry CASCADE;
DROP TABLE IF EXISTS rfid_mapping CASCADE;
DROP TABLE IF EXISTS equipment CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS admins CASCADE;

-- ------------------------------------------------------------
CREATE TABLE students (
    student_id      SERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(160) UNIQUE NOT NULL,
    department      VARCHAR(80),
    password_hash   VARCHAR(255) NOT NULL,
    rfid_tag_id     VARCHAR(64) UNIQUE,         -- current bound tag (denormalized for fast lookup)
    max_borrow_limit INT NOT NULL DEFAULT 3,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE admins (
    admin_id        SERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    username        VARCHAR(80) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
CREATE TYPE equipment_status AS ENUM (
    'AVAILABLE', 'RESERVED', 'ISSUED', 'OVERDUE', 'MAINTENANCE'
);

CREATE TABLE equipment (
    equipment_id       SERIAL PRIMARY KEY,
    name               VARCHAR(120) NOT NULL,
    category           VARCHAR(80),
    description        TEXT,
    total_quantity     INT NOT NULL CHECK (total_quantity >= 0),
    available_quantity INT NOT NULL CHECK (available_quantity >= 0),
    rfid_tag_id        VARCHAR(64) UNIQUE,      -- current bound tag
    status             equipment_status NOT NULL DEFAULT 'AVAILABLE',
    created_at         TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (available_quantity <= total_quantity)
);

-- ------------------------------------------------------------
-- Source-of-truth RFID tag registry. Prevents the same physical
-- tag being bound to two different entities (Novelty 3: self-sync).
CREATE TYPE entity_kind AS ENUM ('STUDENT', 'EQUIPMENT');

CREATE TABLE rfid_mapping (
    mapping_id      SERIAL PRIMARY KEY,
    rfid_tag_id     VARCHAR(64) UNIQUE NOT NULL,
    entity_type     entity_kind NOT NULL,
    entity_id       INT NOT NULL,
    registered_at   TIMESTAMP NOT NULL DEFAULT NOW(),
    active          BOOLEAN NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
CREATE TYPE lab_entry_status AS ENUM ('ACTIVE', 'CLOSED');

CREATE TABLE lab_entry (
    entry_id        SERIAL PRIMARY KEY,
    student_id      INT NOT NULL REFERENCES students(student_id),
    entry_time      TIMESTAMP NOT NULL DEFAULT NOW(),
    exit_time       TIMESTAMP,
    status          lab_entry_status NOT NULL DEFAULT 'ACTIVE'
);

-- One active lab session per student at a time
CREATE UNIQUE INDEX one_active_session_per_student
    ON lab_entry (student_id)
    WHERE status = 'ACTIVE';

-- ------------------------------------------------------------
CREATE TYPE reservation_status AS ENUM ('ACTIVE', 'CONVERTED', 'EXPIRED', 'CANCELLED');

CREATE TABLE reservations (
    reservation_id  SERIAL PRIMARY KEY,
    student_id      INT NOT NULL REFERENCES students(student_id),
    equipment_id    INT NOT NULL REFERENCES equipment(equipment_id),
    reserved_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMP NOT NULL,
    status          reservation_status NOT NULL DEFAULT 'ACTIVE'
);

-- ------------------------------------------------------------
CREATE TYPE transaction_status AS ENUM ('ISSUED', 'OVERDUE', 'RETURNED');

CREATE TABLE transactions (
    transaction_id  SERIAL PRIMARY KEY,
    student_id      INT NOT NULL REFERENCES students(student_id),
    equipment_id    INT NOT NULL REFERENCES equipment(equipment_id),
    issue_date      TIMESTAMP NOT NULL DEFAULT NOW(),
    due_date        TIMESTAMP NOT NULL,
    return_date     TIMESTAMP,
    status          transaction_status NOT NULL DEFAULT 'ISSUED'
);

-- Only one active (ISSUED/OVERDUE) transaction per equipment unit-tag at a time.
-- (Quantity > 1 equipment is tracked in aggregate via available_quantity;
--  a single RFID-tagged unit can only be in one active transaction.)
CREATE UNIQUE INDEX one_active_txn_per_equipment_tag
    ON transactions (equipment_id)
    WHERE status IN ('ISSUED', 'OVERDUE');

CREATE INDEX idx_txn_student ON transactions(student_id);
CREATE INDEX idx_txn_status ON transactions(status);

-- ------------------------------------------------------------
-- Seed an admin (password: admin123 -- change immediately)
-- Hash generated with bcrypt, see backend/src/db/seed.js
