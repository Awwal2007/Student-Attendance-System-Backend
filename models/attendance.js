// src/models/Attendance.js
const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  markedAt: { type: Date, default: Date.now }
}, { timestamps: true });

attendanceSchema.index({ studentId: 1, classId: 1, markedAt: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);