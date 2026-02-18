// src/controllers/attendanceController.js
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const Attendance = require('../models/attendance');
const Student = require('../models/student');
const ClassModel = require('../models/class');

const generateQR = async (req, res, next) => {
  const { classCode, uid } = req.body;
  if (!classCode || !uid) {
    return res.status(400).json({ msg: 'classCode and uid required' });
  }
  try {
    const classObj = await ClassModel.findOne({ classCode });
    if (!classObj) {
      return res.status(404).json({ msg: 'Class not found' });
    }
    const student = await Student.findOne({ uid, classId: classObj._id });
    if (!student) {
      return res.status(404).json({ msg: 'Student not found' });
    }
    const token = jwt.sign(
      { studentId: student._id, classId: classObj._id },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );
    const qrImage = await QRCode.toDataURL(token);
    res.json({ qrImage });
  } catch (err) {
    next(err);
  }
};

const markAttendance = async (req, res, next) => {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ msg: 'Token required' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { studentId, classId } = decoded;
    const student = await Student.findById(studentId);
    if (!student || student.classId.toString() !== classId) {
      return res.status(400).json({ msg: 'Invalid student or class' });
    }
    const classObj = await ClassModel.findById(classId);
    if (classObj.teacherId.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized for this class' });
    }
    const todayStart = new Date().setHours(0, 0, 0, 0);
    const todayEnd = new Date().setHours(23, 59, 59, 999);
    const existing = await Attendance.findOne({
      studentId,
      classId,
      markedAt: { $gte: new Date(todayStart), $lte: new Date(todayEnd) }
    });
    if (existing) {
      return res.status(400).json({ msg: 'Already marked today' });
    }
    const attendance = new Attendance({ studentId, classId });
    await attendance.save();
    res.json({ msg: 'Attendance marked' });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(400).json({ msg: 'Token expired' });
    } else if (err.name === 'JsonWebTokenError') {
      return res.status(400).json({ msg: 'Invalid token' });
    }
    next(err);
  }
};

module.exports = {
  markAttendance,
  generateQR
}