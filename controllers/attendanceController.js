// src/controllers/attendanceController.js
const asyncHandler = require('../middlewares/asyncHandler');
const attendanceService = require('../services/attendanceService');
const { markAttendanceSchema } = require('../validations/attendance.schema');
const logger = require('../utils/logger');

/**
 * POST /api/v1/attendance/mark
 * Public endpoint: Mark attendance by student UID + class code
 * Rate limited to 3 attempts per minute per IP
 *
 * Request body:
 * {
 *   "uid": "SCH-ABC-0001",
 *   "classCode": "ABC123456",
 *   "latitude": 28.6139,
 *   "longitude": 77.2090,
 *   "ipAddress": "192.168.1.1" (optional)
 * }
 */
exports.markAttendance = asyncHandler(async (req, res) => {
  try {
    // **Validate input with Zod**
    const validated = markAttendanceSchema.safeParse(req.body);

    if (!validated.success) {
      const errors = validated.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: errors,
      });
    }

    const ipAddress = validated.data.ipAddress || req.ip;

    // **Call service to mark attendance**
    const result = await attendanceService.markAttendance({
      ...validated.data,
      ipAddress,
    });

    logger.info({
      event: 'ATTENDANCE_API_SUCCESS',
      uid: validated.data.uid,
      status: result.status,
      classCode: validated.data.classCode,
    });

    // **Return success response**
    res.status(201).json({
      success: true,
      message: `Attendance marked as ${result.status}`,
      data: {
        status: result.status,
        timestamp: result.attendance.timestamp,
        distance: result.attendance.distanceFromSchool,
      },
    });
  } catch (err) {
    // **Handle service-level errors gracefully**
    const status = err.status || 500;
    const message = err.message || 'Failed to mark attendance';

    logger.warn({
      event: 'ATTENDANCE_API_ERROR',
      error: message,
      uid: req.body.uid,
      classCode: req.body.classCode,
      ipAddress: req.ip,
    });

    res.status(status).json({
      success: false,
      message:
        status === 500
          ? 'Internal server error'
          : message,
    });
  }
});

/**
 * GET /api/v1/attendance/live/:sessionId
 * Get current live attendance count for a session
 * Protected: requires auth
 */
exports.getLiveCount = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  const count = await attendanceService.getLiveSessionCount(sessionId);

  res.json({
    success: true,
    data: {
      sessionId,
      count,
    },
  });
});

/**
 * GET /api/v1/attendance/summary
 * Get attendance summary with pagination
 * Protected: requires auth + school isolation
 * Query params:
 *   - classId (required)
 *   - startDate (optional, ISO format)
 *   - endDate (optional, ISO format)
 *   - page (default 1)
 *   - limit (default 10)
 */
exports.getAttendanceSummary = asyncHandler(async (req, res) => {
  const { classId, startDate, endDate, page = 1, limit = 10 } = req.query;

  if (!classId) {
    return res.status(400).json({
      success: false,
      message: 'classId is required',
    });
  }

  const summary = await attendanceService.getAttendanceSummary(
    classId,
    req.schoolId, // **From auth middleware (multi-tenancy)**
    startDate,
    endDate,
    parseInt(page, 10),
    parseInt(limit, 10)
  );

  res.json(summary);
});

/**
 * GET /api/v1/attendance/suspicious
 * Get suspicious activity logs (geofence violations)
 * Protected: requires schooladmin+ role
 */
exports.getSuspiciousLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const logs = await attendanceService.getSuspiciousLogs(
    req.schoolId,
    parseInt(page, 10),
    parseInt(limit, 10)
  );

  res.json(logs);
});