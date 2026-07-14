const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { dashboardStats, syncCheck } = require('../controllers/adminController');

router.get('/stats', requireAuth(['admin']), dashboardStats);
router.get('/sync-check', requireAuth(['admin']), syncCheck);

module.exports = router;
