// src/models/AttendanceSession.js
const mongoose = require('mongoose');
const generateCode = require('../utils/generateCode');
const { hash, compare } = require('bcryptjs');

const attendanceSessionSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true,
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true, // **Multi-tenancy enforcement**
    },
    // **Hashed session code (not plaintext) — only teacher sees plaintext in response**
    codeHash: {
      type: String,
      required: true,
    },
    // **Expiry timestamp — automatically marks absent at this time**
    expiresAt: {
      type: Date,
      required: true,
      index: true, // **Fast lookups: find expired sessions for cron**
    },
    // **Session status: active = students can mark, closed = no more markings**
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    // **Who initiated this session**
    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // **Session creation time (used to calculate late threshold)**
    startTime: {
      type: Date,
      default: Date.now,
    },
    // **School's lat/long at time of session (immutable for audit)**
    schoolLatitude: {
      type: Number,
      required: true,
    },
    schoolLongitude: {
      type: Number,
      required: true,
    },
    // **Geofence radius in meters at time of session (immutable)**
    allowedRadius: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// **Pre-save hook: hash the plaintext code before storing**
attendanceSessionSchema.pre('save', async function (next) {
  if (!this.codeHash) {
    const plain = generateCode();
    this.codeHash = await hash(plain, 10); // bcrypt rounds = 10
    // **Store plaintext temporarily in memory (response only, never in DB)**
    this._plainCode = plain;
  }
  next();
});

// **Instance method: securely compare provided code with hash**
attendanceSessionSchema.methods.compareCode = async function (plainCode) {
  return await compare(plainCode, this.codeHash);
};

// **Compound Index: find all active, non-expired sessions for a class**
attendanceSessionSchema.index({ classId: 1, active: 1, expiresAt: 1 });

// **Index for cron: find all expired active sessions to auto-mark absent**
attendanceSessionSchema.index({ expiresAt: 1, active: 1 });

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);