// src/routes/attendanceRoutes.js
const express = require('express');
const {
  markAttendance,
  getLiveCount,
  getAttendanceSummary,
  getSuspiciousLogs,
} = require('../controllers/attendanceController');
const { attendanceLimiter } = require('../middlewares/rateLimiter');
const { protect, authorizeRoles, restrictToSchool } = require('../middlewares/auth');

const router = express.Router();

// **PUBLIC endpoint: Mark attendance (rate limited, no auth required)**
router.post('/mark', attendanceLimiter, markAttendance);

// **PROTECTED endpoints (requires JWT + school isolation)**
router.get('/live/:sessionId', protect, getLiveCount);

router.get('/summary', protect, restrictToSchool, getAttendanceSummary);

// **ADMIN only: View suspicious activity logs**
router.get(
  '/suspicious',
  protect,
  authorizeRoles('schooladmin', 'superadmin'),
  restrictToSchool,
  getSuspiciousLogs
);

module.exports = router;