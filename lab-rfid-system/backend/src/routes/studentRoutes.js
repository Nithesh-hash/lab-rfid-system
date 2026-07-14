const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { listStudents, getStudent, setBorrowLimit } = require('../controllers/studentController');

router.get('/', requireAuth(['admin']), listStudents);
router.get('/:id', requireAuth(), getStudent);
router.patch('/:id/borrow-limit', requireAuth(['admin']), setBorrowLimit);

module.exports = router;
