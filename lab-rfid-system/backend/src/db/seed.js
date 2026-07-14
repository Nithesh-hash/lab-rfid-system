/**
 * Seeds an initial admin account and a few sample equipment records.
 * Run once after applying schema.sql:  npm run seed
 */
const bcrypt = require('bcryptjs');
const pool = require('./pool');

async function seed() {
  const passwordHash = await bcrypt.hash('admin123', 10);

  await pool.query(
    `INSERT INTO admins (name, username, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO NOTHING`,
    ['Lab Administrator', 'admin', passwordHash]
  );

  const sampleEquipment = [
    ['Oscilloscope', 'Electronics', 'Digital storage oscilloscope, 100MHz', 5, 'EQ-RFID-001'],
    ['Function Generator', 'Electronics', 'Dual channel signal generator', 4, 'EQ-RFID-002'],
    ['Digital Multimeter', 'Electronics', 'Handheld multimeter', 10, 'EQ-RFID-003'],
    ['3D Printer', 'Fabrication', 'FDM 3D printer, PLA/ABS', 2, 'EQ-RFID-004'],
    ['Compound Microscope', 'Biology', '1000x optical microscope', 6, 'EQ-RFID-005']
  ];

  for (const [name, category, description, qty, tag] of sampleEquipment) {
    await pool.query(
      `INSERT INTO equipment (name, category, description, total_quantity, available_quantity, rfid_tag_id, status)
       VALUES ($1, $2, $3, $4, $4, $5, 'AVAILABLE')
       ON CONFLICT (rfid_tag_id) DO NOTHING`,
      [name, category, description, qty, tag]
    );

    await pool.query(
      `INSERT INTO rfid_mapping (rfid_tag_id, entity_type, entity_id)
       SELECT $1::varchar, 'EQUIPMENT', equipment_id FROM equipment WHERE rfid_tag_id = $1::varchar
       ON CONFLICT (rfid_tag_id) DO NOTHING`,
      [tag]
    );
  }

  console.log('Seed complete. Admin login -> username: admin / password: admin123');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
