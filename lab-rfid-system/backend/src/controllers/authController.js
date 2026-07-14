const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');

const studentLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query('SELECT * FROM students WHERE email = $1', [email]);
  const student = rows[0];
  if (!student || !(await bcrypt.compare(password, student.password_hash))) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = jwt.sign(
    { role: 'student', student_id: student.student_id, name: student.name },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
  res.json({
    token,
    user: { student_id: student.student_id, name: student.name, email: student.email }
  });
});

const adminLogin = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const { rows } = await pool.query('SELECT * FROM admins WHERE username = $1', [username]);
  const admin = rows[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  const token = jwt.sign(
    { role: 'admin', admin_id: admin.admin_id, name: admin.name },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
  res.json({ token, user: { admin_id: admin.admin_id, name: admin.name } });
});

const registerStudent = asyncHandler(async (req, res) => {
  const { name, email, password, department } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO students (name, email, department, password_hash)
     VALUES ($1, $2, $3, $4) RETURNING student_id, name, email, department`,
    [name, email, department, passwordHash]
  );
  res.status(201).json(rows[0]);
});

module.exports = { studentLogin, adminLogin, registerStudent };
