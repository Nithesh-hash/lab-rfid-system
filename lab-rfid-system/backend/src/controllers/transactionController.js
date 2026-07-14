const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');

const listTransactions = asyncHandler(async (req, res) => {
  const { status, student_id, equipment_id } = req.query;
  const clauses = [];
  const params = [];

  if (status) {
    params.push(status);
    clauses.push(`t.status = $${params.length}`);
  }
  if (student_id) {
    params.push(student_id);
    clauses.push(`t.student_id = $${params.length}`);
  }
  if (equipment_id) {
    params.push(equipment_id);
    clauses.push(`t.equipment_id = $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT t.*, s.name AS student_name, e.name AS equipment_name
     FROM transactions t
     JOIN students s ON s.student_id = t.student_id
     JOIN equipment e ON e.equipment_id = t.equipment_id
     ${where}
     ORDER BY t.issue_date DESC`,
    params
  );
  res.json(rows);
});

const overdueTransactions = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.*, s.name AS student_name, e.name AS equipment_name
     FROM transactions t
     JOIN students s ON s.student_id = t.student_id
     JOIN equipment e ON e.equipment_id = t.equipment_id
     WHERE t.status = 'OVERDUE'
     ORDER BY t.due_date ASC`
  );
  res.json(rows);
});

const myTransactions = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.*, e.name AS equipment_name, e.category
     FROM transactions t
     JOIN equipment e ON e.equipment_id = t.equipment_id
     WHERE t.student_id = $1
     ORDER BY t.issue_date DESC`,
    [req.user.student_id]
  );
  res.json(rows);
});

module.exports = { listTransactions, overdueTransactions, myTransactions };
