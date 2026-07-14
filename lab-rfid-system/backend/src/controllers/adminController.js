const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');
const { runConsistencyChecks } = require('../services/syncGuard');

const dashboardStats = asyncHandler(async (req, res) => {
  const [equipmentCounts, txnCounts, activeSessions] = await Promise.all([
    pool.query(`SELECT status, COUNT(*) FROM equipment GROUP BY status`),
    pool.query(`SELECT status, COUNT(*) FROM transactions GROUP BY status`),
    pool.query(`SELECT COUNT(*) FROM lab_entry WHERE status = 'ACTIVE'`)
  ]);

  const toMap = (rows) =>
    rows.reduce((acc, r) => ({ ...acc, [r.status]: parseInt(r.count, 10) }), {});

  res.json({
    equipment: toMap(equipmentCounts.rows),
    transactions: toMap(txnCounts.rows),
    students_currently_in_lab: parseInt(activeSessions.rows[0].count, 10)
  });
});

const syncCheck = asyncHandler(async (req, res) => {
  const issues = await runConsistencyChecks();
  res.json({ issue_count: issues.length, issues });
});

module.exports = { dashboardStats, syncCheck };
