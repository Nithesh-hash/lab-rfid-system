require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const equipmentRoutes = require('./routes/equipmentRoutes');
const studentRoutes = require('./routes/studentRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const rfidRoutes = require('./routes/rfidRoutes');
const issueReturnRoutes = require('./routes/issueReturnRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');
const { startOverdueJob } = require('./services/overdueJob');

const app = express();

// In production, set CORS_ORIGIN to your deployed Vercel frontend URL
// (e.g. https://labtrack.vercel.app). Falls back to allow-all for local dev.
const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true, service: 'lab-rfid-backend' }));

app.use('/api/auth', authRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/rfid', rfidRoutes);
app.use('/api', issueReturnRoutes); // exposes /api/issue and /api/return
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Lab RFID backend running on http://localhost:${PORT}`);
  startOverdueJob();
});
