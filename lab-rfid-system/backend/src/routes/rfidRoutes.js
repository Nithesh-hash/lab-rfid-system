const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { studentScan, equipmentScan, registerTag } = require('../controllers/rfidController');

// These are called directly by the ESP32 device (Phase 2) — no JWT needed
// for the scan endpoints since the kiosk is a fixed, trusted device.
router.post('/student-scan', studentScan);
router.post('/equipment-scan', equipmentScan);
router.post('/register', requireAuth(['admin']), registerTag);

module.exports = router;
