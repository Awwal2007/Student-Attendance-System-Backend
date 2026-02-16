// src/routes/attendanceRoutes.js
const express = require('express');
const attendanceRouter = express.Router();
const {markAttendance, generateQR} = require('../controllers/attendanceController');
const { authorizeRoles, protect } = require('../middlewares/auth');

attendanceRouter.post('/generate-qr', generateQR);  // Public for students
attendanceRouter.post('/mark', protect, authorizeRoles('owner', 'teacher'), markAttendance);

module.exports = attendanceRouter;