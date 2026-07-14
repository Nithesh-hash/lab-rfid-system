const express = require('express');
const router = express.Router();
const { studentLogin, adminLogin, registerStudent } = require('../controllers/authController');

router.post('/student/login', studentLogin);
router.post('/admin/login', adminLogin);
router.post('/student/register', registerStudent); // admin uses this to onboard students

module.exports = router;
