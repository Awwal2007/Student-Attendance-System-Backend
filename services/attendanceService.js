// src/services/attendanceService.js
const Attendance = require('../models/Attendance.js');
const Student = require('../models/student');
const AttendanceSession = require('../models/AttendanceSession');
const Class = require('../models/class');
const School = require('../models/School');
const haversine = require('../utils/haversine');
const logger = require('../utils/logger');
const cache = require('../utils/cache');

class AttendanceService {
  /**
   * Mark attendance for a student
   * Performs:
   * 1. Validate student UID & class code
   * 2. Verify active session exists & code matches (hashed comparison)
   * 3. Check for duplicate marking
   * 4. Geofence validation (Haversine distance)
   * 5. Determine status (present/late based on grace period)
   * 6. Save attendance record with location & IP
   * 7. Invalidate cache
   *
   * Returns: { attendance, status }
   */
  async markAttendance({ uid, classCode, latitude, longitude, ipAddress = 'unknown' }) {
    // **Step 1: Find student**
    const student = await Student.findOne({ uid })
      .populate({ path: 'classId', populate: { path: 'schoolId' } })
      .lean();

    if (!student) {
      const err = new Error('Invalid student UID');
      err.status = 404;
      throw err;
    }

    // **Verify student is active**
    if (!student.isActive) {
      const err = new Error('Student account is inactive');
      err.status = 403;
      throw err;
    }

    // **Step 2: Find active session for this class with matching code (hashed)**
    // Cache recently validated sessions to reduce bcrypt comparisons
    const cacheKey = `session_${student.classId._id}`;
    let sessions = cache.get(cacheKey);

    if (!sessions) {
      sessions = await AttendanceSession.find({
        classId: student.classId._id,
        active: true,
        expiresAt: { $gt: new Date() },
      }).lean(); // **Use lean() for read-only queries**
      cache.set(cacheKey, sessions, 30); // 30-second cache
    }

    let validSession = null;
    for (const session of sessions) {
      // **Compare provided code with hashed code**
      if (await AttendanceSession.findById(session._id).then((s) => s.compareCode(classCode))) {
        validSession = session;
        break;
      }
    }

    if (!validSession) {
      const err = new Error('Invalid or expired session code');
      err.status = 401;
      throw err;
    }

    // **Step 3: Check for duplicate attendance (already marked in this session)**
    const existing = await Attendance.findOne({
      studentId: student._id,
      sessionId: validSession._id,
    }).lean();

    if (existing) {
      const err = new Error('Attendance already marked for this session');
      err.status = 400;
      throw err;
    }

    // **Step 4: Geofence validation**
    const distance = haversine(
      latitude,
      longitude,
      validSession.schoolLatitude,
      validSession.schoolLongitude
    );

    const allowedRadius = validSession.allowedRadius;
    let suspiciousLocation = false;

    if (distance > allowedRadius) {
      suspiciousLocation = true;
      // **Log suspicious activity for audit**
      logger.warn({
        type: 'GEOFENCE_VIOLATION',
        studentId: student._id,
        classCode,
        distance: distance.toFixed(2),
        allowed: allowedRadius,
        latitude,
        longitude,
        ipAddress,
      });
    }

    // **Step 5: Determine status (present vs late)**
    const now = new Date();
    const startTime = validSession.startTime;
    const presentWindowMs = 5 * 60 * 1000; // **5-minute grace period for "present"**
    const status = now - startTime <= presentWindowMs ? 'present' : 'late';

    // **Step 6: Save attendance**
    const attendance = await Attendance.create({
      studentId: student._id,
      classId: student.classId._id,
      schoolId: student.schoolId._id,
      sessionId: validSession._id,
      status,
      timestamp: now,
      latitude,
      longitude,
      ipAddress,
      distanceFromSchool: Math.round(distance),
      suspiciousLocation,
    });

    // **Step 7: Invalidate cache for live count**
    cache.del(cacheKey);
    cache.del(`liveCount_${validSession._id}`);

    logger.info({
      event: 'ATTENDANCE_MARKED',
      studentId: student._id,
      status,
      classCode,
      distance: distance.toFixed(2),
    });

    return { attendance, status };
  }

  /**
   * Get live attendance count for an active session
   * Uses cache to avoid repeated database queries
   */
  async getLiveSessionCount(sessionId) {
    const cacheKey = `liveCount_${sessionId}`;
    const cached = cache.get(cacheKey);

    if (cached) return cached;

    const count = await Attendance.countDocuments({ sessionId }).lean();
    cache.set(cacheKey, count, 30); // 30-second TTL
    return count;
  }

  /**
   * Get attendance summary with aggregation
   * Returns status counts grouped by date
   * Supports pagination
   */
  async getAttendanceSummary(classId, schoolId, startDate, endDate, page = 1, limit = 10) {
    // **Multi-tenancy: always filter by schoolId**
    const match = {
      classId,
      schoolId,
    };

    if (startDate && endDate) {
      match.timestamp = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const skip = (page - 1) * limit;

    // **Aggregation pipeline for analytics**
    const aggregation = await Attendance.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            status: '$status',
            date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1, '_id.status': 1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    // **Get total count for pagination**
    const totalResults = await Attendance.countDocuments(match);
    const totalPages = Math.ceil(totalResults / limit);

    return {
      success: true,
      data: aggregation,
      pagination: {
        total: totalResults,
        page,
        limit,
        pages: totalPages,
      },
    };
  }

  /**
   * Get suspicious activity logs (geofence violations)
   * For audit and security review
   */
  async getSuspiciousLogs(schoolId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const logs = await Attendance.find({
      schoolId,
      suspiciousLocation: true,
    })
      .populate('studentId', 'uid name')
      .populate('classId', 'name')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Attendance.countDocuments({
      schoolId,
      suspiciousLocation: true,
    });

    return {
      success: true,
      data: logs,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = new AttendanceService();