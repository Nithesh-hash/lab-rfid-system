const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  listTransactions,
  overdueTransactions,
  myTransactions
} = require('../controllers/transactionController');

router.get('/', requireAuth(['admin']), listTransactions);
router.get('/overdue', requireAuth(['admin']), overdueTransactions);
router.get('/mine', requireAuth(['student']), myTransactions);

module.exports = router;
