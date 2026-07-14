const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');

const listStudents = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT student_id, name, email, department, rfid_tag_id, max_borrow_limit, created_at
     FROM students ORDER BY student_id`
  );
  res.json(rows);
});

const getStudent = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT student_id, name, email, department, rfid_tag_id, max_borrow_limit, created_at
     FROM students WHERE student_id = $1`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Student not found.' });
  res.json(rows[0]);
});

const setBorrowLimit = asyncHandler(async (req, res) => {
  const { max_borrow_limit } = req.body;
  const { rows } = await pool.query(
    `UPDATE students SET max_borrow_limit = $1 WHERE student_id = $2 RETURNING student_id, name, max_borrow_limit`,
    [max_borrow_limit, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Student not found.' });
  res.json(rows[0]);
});

module.exports = { listStudents, getStudent, setBorrowLimit };
