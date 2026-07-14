const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');
const { nextState, StateMachineError } = require('../services/stateMachine');

const DEFAULT_BORROW_DAYS = parseInt(process.env.DEFAULT_BORROW_DAYS || '7', 10);

/**
 * POST /api/rfid/student-scan
 * Simulates/receives an ESP32 scan of a student's ID card at lab entry.
 * Opens a Lab_Entry session if none is active; otherwise returns the
 * existing session (idempotent tap).
 */
const studentScan = asyncHandler(async (req, res) => {
  const { rfid_tag_id } = req.body;
  const { rows: students } = await pool.query('SELECT * FROM students WHERE rfid_tag_id = $1', [
    rfid_tag_id
  ]);
  const student = students[0];
  if (!student) return res.status(404).json({ error: 'Unrecognized student RFID tag.' });

  const { rows: existing } = await pool.query(
    `SELECT * FROM lab_entry WHERE student_id = $1 AND status = 'ACTIVE'`,
    [student.student_id]
  );

  if (existing[0]) {
    return res.json({ message: 'Student already has an active lab session.', session: existing[0], student });
  }

  const { rows } = await pool.query(
    `INSERT INTO lab_entry (student_id) VALUES ($1) RETURNING *`,
    [student.student_id]
  );
  res.status(201).json({ message: 'Lab entry recorded.', session: rows[0], student });
});

/**
 * POST /api/rfid/equipment-scan
 * Looks up equipment by tag and returns its current state — used by the
 * kiosk UI to show what's about to be issued/returned before confirming.
 */
const equipmentScan = asyncHandler(async (req, res) => {
  const { rfid_tag_id } = req.body;
  const { rows } = await pool.query('SELECT * FROM equipment WHERE rfid_tag_id = $1', [
    rfid_tag_id
  ]);
  if (!rows[0]) return res.status(404).json({ error: 'Unrecognized equipment RFID tag.' });
  res.json(rows[0]);
});

/**
 * POST /api/issue
 * Body: { student_rfid, equipment_rfid, borrow_days? }
 *
 * Validation sequence (NOVELTY 1 + 2 combined):
 *   1. Student exists and has an active lab session.
 *   2. Equipment exists.
 *   3. Equipment is currently AVAILABLE (state machine enforces this).
 *   4. Student has not exceeded their borrowing limit.
 *   5. No existing active transaction for this equipment (DB constraint backs this up).
 */
const issueEquipment = asyncHandler(async (req, res) => {
  const { student_rfid, equipment_rfid, borrow_days } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows: studentRows } = await client.query(
      'SELECT * FROM students WHERE rfid_tag_id = $1 FOR UPDATE',
      [student_rfid]
    );
    const student = studentRows[0];
    if (!student) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Unrecognized student RFID tag.' });
    }

    const { rows: sessionRows } = await client.query(
      `SELECT * FROM lab_entry WHERE student_id = $1 AND status = 'ACTIVE'`,
      [student.student_id]
    );
    if (!sessionRows[0]) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Student has no active lab session. Scan lab entry card first.' });
    }

    const { rows: equipmentRows } = await client.query(
      'SELECT * FROM equipment WHERE rfid_tag_id = $1 FOR UPDATE',
      [equipment_rfid]
    );
    const equipment = equipmentRows[0];
    if (!equipment) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Unrecognized equipment RFID tag.' });
    }

    const { rows: activeCountRows } = await client.query(
      `SELECT COUNT(*) FROM transactions WHERE student_id = $1 AND status IN ('ISSUED','OVERDUE')`,
      [student.student_id]
    );
    if (parseInt(activeCountRows[0].count, 10) >= student.max_borrow_limit) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: `Borrowing limit reached (${student.max_borrow_limit}). Return equipment before issuing more.`
      });
    }

    // Core novelty: state machine gate. Throws StateMachineError if equipment
    // isn't AVAILABLE (already issued, in maintenance, etc.)
    const newStatus = nextState(equipment.status, 'ISSUE');

    const days = borrow_days || DEFAULT_BORROW_DAYS;
    const { rows: txnRows } = await client.query(
      `INSERT INTO transactions (student_id, equipment_id, issue_date, due_date, status)
       VALUES ($1, $2, NOW(), NOW() + ($3 || ' days')::interval, 'ISSUED')
       RETURNING *`,
      [student.student_id, equipment.equipment_id, days]
    );

    await client.query(
      `UPDATE equipment SET status = $1, available_quantity = available_quantity - 1 WHERE equipment_id = $2`,
      [newStatus, equipment.equipment_id]
    );

    await client.query('COMMIT');
    res.status(201).json({
      message: `${equipment.name} issued to ${student.name}.`,
      transaction: txnRows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof StateMachineError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    if (err.code === '23505') {
      return res.status(409).json({ error: 'This equipment already has an active transaction (duplicate issue blocked).' });
    }
    throw err;
  } finally {
    client.release();
  }
});

/**
 * POST /api/return
 * Body: { student_rfid, equipment_rfid }
 *
 * Validates: equipment was actually issued to THIS student, and the
 * transaction is currently active, before closing it out.
 */
const returnEquipment = asyncHandler(async (req, res) => {
  const { student_rfid, equipment_rfid } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows: studentRows } = await client.query('SELECT * FROM students WHERE rfid_tag_id = $1', [
      student_rfid
    ]);
    const student = studentRows[0];
    if (!student) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Unrecognized student RFID tag.' });
    }

    const { rows: equipmentRows } = await client.query(
      'SELECT * FROM equipment WHERE rfid_tag_id = $1 FOR UPDATE',
      [equipment_rfid]
    );
    const equipment = equipmentRows[0];
    if (!equipment) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Unrecognized equipment RFID tag.' });
    }

    const { rows: txnRows } = await client.query(
      `SELECT * FROM transactions
       WHERE equipment_id = $1 AND status IN ('ISSUED','OVERDUE') FOR UPDATE`,
      [equipment.equipment_id]
    );
    const txn = txnRows[0];

    if (!txn) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This equipment has no active transaction — return rejected.' });
    }
    if (txn.student_id !== student.student_id) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: 'This equipment was issued to a different student. Return rejected — ownership mismatch.'
      });
    }

    const newStatus = nextState(equipment.status, 'RETURN');

    await client.query(
      `UPDATE transactions SET status = 'RETURNED', return_date = NOW() WHERE transaction_id = $1`,
      [txn.transaction_id]
    );
    await client.query(
      `UPDATE equipment SET status = $1, available_quantity = available_quantity + 1 WHERE equipment_id = $2`,
      [newStatus, equipment.equipment_id]
    );

    await client.query('COMMIT');
    res.json({ message: `${equipment.name} returned by ${student.name}.`, transaction_id: txn.transaction_id });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof StateMachineError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    throw err;
  } finally {
    client.release();
  }
});

/**
 * POST /api/rfid/register
 * Admin binds a raw RFID tag to a student or equipment record.
 * Rejects if the tag is already bound elsewhere (Novelty 3 guard).
 */
const registerTag = asyncHandler(async (req, res) => {
  const { rfid_tag_id, entity_type, entity_id } = req.body; // entity_type: 'STUDENT' | 'EQUIPMENT'

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: existingTag } = await client.query(
      `SELECT * FROM rfid_mapping WHERE rfid_tag_id = $1 AND active = TRUE`,
      [rfid_tag_id]
    );
    if (existingTag[0]) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: `Tag ${rfid_tag_id} is already bound to ${existingTag[0].entity_type} #${existingTag[0].entity_id}.`
      });
    }

    await client.query(
      `INSERT INTO rfid_mapping (rfid_tag_id, entity_type, entity_id) VALUES ($1, $2, $3)`,
      [rfid_tag_id, entity_type, entity_id]
    );

    const table = entity_type === 'STUDENT' ? 'students' : 'equipment';
    const idCol = entity_type === 'STUDENT' ? 'student_id' : 'equipment_id';
    await client.query(`UPDATE ${table} SET rfid_tag_id = $1 WHERE ${idCol} = $2`, [
      rfid_tag_id,
      entity_id
    ]);

    await client.query('COMMIT');
    res.status(201).json({ message: `Tag ${rfid_tag_id} bound to ${entity_type} #${entity_id}.` });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

module.exports = { studentScan, equipmentScan, issueEquipment, returnEquipment, registerTag };
