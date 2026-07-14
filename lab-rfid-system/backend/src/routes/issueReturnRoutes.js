const express = require('express');
const router = express.Router();
const { issueEquipment, returnEquipment } = require('../controllers/rfidController');

// Called by the ESP32 kiosk (or the simulated-scan UI in Phase 1)
router.post('/issue', issueEquipment);
router.post('/return', returnEquipment);

module.exports = router;
