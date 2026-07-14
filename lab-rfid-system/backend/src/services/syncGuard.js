/**
 * NOVELTY 3 — Self-Synchronizing Inventory Management
 *
 * These checks run automatically around every issue/return, and can also
 * be triggered manually from the admin dashboard (GET /api/admin/sync-check).
 * They don't "fix" data silently — they flag inconsistencies so a human
 * or the hardware layer can resolve them. Silent auto-correction would
 * hide real tampering or wiring faults, which defeats the point.
 */
const pool = require('../db/pool');

async function runConsistencyChecks() {
  const issues = [];

  // 1. Equipment marked AVAILABLE but has an active (ISSUED/OVERDUE) transaction.
  const ghostIssued = await pool.query(`
    SELECT e.equipment_id, e.name, e.status, t.transaction_id
    FROM equipment e
    JOIN transactions t ON t.equipment_id = e.equipment_id AND t.status IN ('ISSUED','OVERDUE')
    WHERE e.status = 'AVAILABLE'
  `);
  ghostIssued.rows.forEach((row) => {
    issues.push({
      type: 'AVAILABLE_BUT_ACTIVE_TRANSACTION',
      equipment_id: row.equipment_id,
      detail: `Equipment "${row.name}" is marked AVAILABLE but transaction #${row.transaction_id} is still active.`
    });
  });

  // 2. Equipment marked ISSUED/OVERDUE but has no active transaction.
  const orphanIssued = await pool.query(`
    SELECT e.equipment_id, e.name, e.status
    FROM equipment e
    WHERE e.status IN ('ISSUED', 'OVERDUE')
    AND NOT EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.equipment_id = e.equipment_id AND t.status IN ('ISSUED','OVERDUE')
    )
  `);
  orphanIssued.rows.forEach((row) => {
    issues.push({
      type: 'ISSUED_WITHOUT_TRANSACTION',
      equipment_id: row.equipment_id,
      detail: `Equipment "${row.name}" is marked ${row.status} but has no matching active transaction.`
    });
  });

  // 3. Available quantity mismatch vs total minus active transactions (for multi-unit categories).
  const qtyMismatch = await pool.query(`
    SELECT e.equipment_id, e.name, e.total_quantity, e.available_quantity,
           (e.total_quantity - COUNT(t.transaction_id) FILTER (WHERE t.status IN ('ISSUED','OVERDUE'))) AS expected_available
    FROM equipment e
    LEFT JOIN transactions t ON t.equipment_id = e.equipment_id
    GROUP BY e.equipment_id
    HAVING e.available_quantity <> (e.total_quantity - COUNT(t.transaction_id) FILTER (WHERE t.status IN ('ISSUED','OVERDUE')))
  `);
  qtyMismatch.rows.forEach((row) => {
    issues.push({
      type: 'QUANTITY_MISMATCH',
      equipment_id: row.equipment_id,
      detail: `Equipment "${row.name}" shows available=${row.available_quantity}, expected=${row.expected_available}.`
    });
  });

  return issues;
}

module.exports = { runConsistencyChecks };
