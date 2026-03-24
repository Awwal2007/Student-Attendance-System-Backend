// src/models/Attendance.js
const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    // **Student who marked attendance**
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    // **Class context (denormalized for query performance)**
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true,
    },
    // **School (multi-tenancy enforcement)**
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    // **Session this attendance is linked to**
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AttendanceSession',
      required: true,
      index: true,
    },
    // **Attendance status: present (on time) | late (after grace period) | absent (auto-marked by cron)**
    status: {
      type: String,
      enum: ['present', 'late', 'absent'],
      required: true,
      index: true,
    },
    // **UTC timestamp when attendance was marked (from student device or cron)**
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    // **GPS coordinates captured at marking time**
    latitude: {
      type: Number,
      required: false,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: false,
      min: -180,
      max: 180,
    },
    // **IP address for suspicious activity detection**
    ipAddress: {
      type: String,
      trim: true,
    },
    // **Distance in meters (calculated at marking time)**
    distanceFromSchool: {
      type: Number,
      required: false,
      min: 0,
    },
    // **Flag for suspicious markings outside geofence (true = violated, false = within bounds)**
    suspiciousLocation: {
      type: Boolean,
      default: false,
      index: true, // **Fast query for audit logs**
    },
    // **Has email notification been sent (prevents duplicate emails)**
    sentNotification: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// **Unique Index: prevent duplicate attendance for same student + session**
attendanceSchema.index({ studentId: 1, sessionId: 1 }, { unique: true });

// **Compound Index: daily attendance reports by class**
attendanceSchema.index({ classId: 1, timestamp: 1, status: 1 });

// **Compound Index: attendance records by student**
attendanceSchema.index({ studentId: 1, timestamp: -1 });

// **Index for analytics: suspicious activity logs**
attendanceSchema.index({ schoolId: 1, suspiciousLocation: 1, timestamp: -1 });

module.exports = mongoose.model('Attendance', attendanceSchema);