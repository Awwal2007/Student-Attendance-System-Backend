// src/cron/autoAbsent.js
const cron = require('node-cron');
const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/Attendance');
const Student = require('../models/student');
const logger = require('../utils/logger');

/**
 * Cron Job: Auto-mark absent for expired sessions
 * Runs every minute (* * * * *)
 *
 * Flow:
 * 1. Find all expired, active sessions (expiresAt < now)
 * 2. For each session, find all students in that class
 * 3. Find students who ALREADY marked attendance (present/late)
 * 4. Mark remaining students as absent
 * 5. Close the session (active=false)
 *
 * Handles errors gracefully without crashing the cron
 */
cron.schedule('* * * * *', async () => {
  try {
    const now = new Date();

    // **Find all expired, active sessions**
    const expiredSessions = await AttendanceSession.find({
      expiresAt: { $lt: now },
      active: true,
    }).lean();

    if (expiredSessions.length === 0) {
      return; // **No expired sessions, skip**
    }

    let totalAbsentMarked = 0;

    for (const session of expiredSessions) {
      try {
        // **Find all students in this class**
        const students = await Student.find({
          classId: session.classId,
          isActive: true,
        })
          .select('_id')
          .lean();

        const studentIds = students.map((s) => s._id);

        if (studentIds.length === 0) {
          // **No students in class, just close session**
          await AttendanceSession.updateOne({ _id: session._id }, { active: false });
          continue;
        }

        // **Find students who already marked attendance for this session**
        const markedAttendances = await Attendance.find({
          sessionId: session._id,
        })
          .select('studentId')
          .lean();

        const markedStudentIds = new Set(markedAttendances.map((a) => a.studentId.toString()));

        // **Find students NOT in marked list (absent)**
        const absentStudentIds = studentIds.filter(
          (id) => !markedStudentIds.has(id.toString())
        );

        // **Bulk insert absent records**
        if (absentStudentIds.length > 0) {
          const absentRecords = absentStudentIds.map((studentId) => ({
            studentId,
            classId: session.classId,
            schoolId: session.schoolId,
            sessionId: session._id,
            status: 'absent',
            timestamp: now,
            latitude: 0,
            longitude: 0,
            ipAddress: 'cron_auto_absent',
            distanceFromSchool: null,
            suspiciousLocation: false,
            sentNotification: false,
          }));

          await Attendance.insertMany(absentRecords);
          totalAbsentMarked += absentRecords.length;

          logger.info({
            event: 'CRON_AUTO_ABSENT',
            sessionId: session._id,
            classId: session.classId,
            count: absentRecords.length,
          });
        }

        // **Close the session (set active=false)**
        await AttendanceSession.updateOne({ _id: session._id }, { active: false });
      } catch (sessionErr) {
        // **Log error for this session but continue with next**
        logger.error({
          event: 'CRON_SESSION_ERROR',
          sessionId: session._id,
          error: sessionErr.message,
        });
      }
    }

    logger.info({
      event: 'CRON_AUTO_ABSENT_COMPLETE',
      sessionsProcessed: expiredSessions.length,
      totalAbsentMarked,
    });
  } catch (error) {
    // **Catch-all for cron errors (prevent process crash)**
    logger.error({
      event: 'CRON_AUTO_ABSENT_FAILED',
      error: error.message,
      stack: error.stack,
    });
  }
});

module.exports = cron;