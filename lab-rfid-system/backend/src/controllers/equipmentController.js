const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');

const listEquipment = asyncHandler(async (req, res) => {
  const { status, category, search } = req.query;
  const clauses = [];
  const params = [];

  if (status) {
    params.push(status);
    clauses.push(`status = $${params.length}`);
  }
  if (category) {
    params.push(category);
    clauses.push(`category = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    clauses.push(`name ILIKE $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT * FROM equipment ${where} ORDER BY equipment_id`,
    params
  );
  res.json(rows);
});

const getEquipment = asyncHandler(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM equipment WHERE equipment_id = $1', [
    req.params.id
  ]);
  if (!rows[0]) return res.status(404).json({ error: 'Equipment not found.' });
  res.json(rows[0]);
});

const createEquipment = asyncHandler(async (req, res) => {
  const { name, category, description, total_quantity, rfid_tag_id } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO equipment (name, category, description, total_quantity, available_quantity, rfid_tag_id)
       VALUES ($1, $2, $3, $4, $4, $5) RETURNING *`,
      [name, category, description, total_quantity, rfid_tag_id || null]
    );

    if (rfid_tag_id) {
      await client.query(
        `INSERT INTO rfid_mapping (rfid_tag_id, entity_type, entity_id) VALUES ($1, 'EQUIPMENT', $2)`,
        [rfid_tag_id, rows[0].equipment_id]
      );
    }
    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'That RFID tag is already registered to another entity.' });
    }
    throw err;
  } finally {
    client.release();
  }
});

const updateEquipment = asyncHandler(async (req, res) => {
  const { name, category, description, total_quantity } = req.body;
  const { rows } = await pool.query(
    `UPDATE equipment SET
       name = COALESCE($1, name),
       category = COALESCE($2, category),
       description = COALESCE($3, description),
       total_quantity = COALESCE($4, total_quantity)
     WHERE equipment_id = $5 RETURNING *`,
    [name, category, description, total_quantity, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Equipment not found.' });
  res.json(rows[0]);
});

const deleteEquipment = asyncHandler(async (req, res) => {
  await pool.query('DELETE FROM equipment WHERE equipment_id = $1', [req.params.id]);
  res.status(204).send();
});

const setMaintenance = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE equipment SET status = CASE WHEN status = 'MAINTENANCE' THEN 'AVAILABLE' ELSE 'MAINTENANCE' END
     WHERE equipment_id = $1 AND status IN ('AVAILABLE', 'MAINTENANCE')
     RETURNING *`,
    [req.params.id]
  );
  if (!rows[0]) {
    return res.status(409).json({ error: 'Equipment must be AVAILABLE to send to maintenance.' });
  }
  res.json(rows[0]);
});

module.exports = {
  listEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  setMaintenance
};
