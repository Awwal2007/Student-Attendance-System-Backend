const Class = require('../models/class');
const Student = require('../models/student');
const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/AttendanceSession');
const { Parser } = require('json2csv');
const generateUID = require('../utils/generateUID');
const generateCode = require('../utils/generateCode');
const bcrypt = require('bcryptjs');
const config = require('../config');
const cache = require('../utils/cache');

class TeacherService {
  async createClass(teacherId, classData) {
    const newClass = await Class.create({
      ...classData,
      teacherId,
    });
    return newClass;
  }

  async addStudent(classId, studentName, teacherId) {
    // Verify teacher owns class
    const classExists = await Class.findOne({ _id: classId, teacherId });
    if (!classExists) throw new Error('Unauthorized or class not found');
    const uid = await generateUID();
    const student = await Student.create({ name: studentName, classId, uid });
    return student;
  }

  async generateSession(classId, teacherId, durationMinutes = config.sessionDurationMinutes) {
    const classExists = await Class.findOne({ _id: classId, teacherId });
    if (!classExists) throw new Error('Unauthorized or class not found');

    const expiresAt = new Date(Date.now() + durationMinutes * 60000);
    const plainCode = generateCode();
    const codeHash = await bcrypt.hash(plainCode, 10);

    const session = await AttendanceSession.create({
      classId,
      codeHash,
      plainCode,
      expiresAt,
      startedBy: teacherId,
      startTime: new Date(),
    });

    // Cache the plain code for teacher display (but only for active session)
    cache.set(`sessionCode_${session._id}`, plainCode, durationMinutes * 60);
    return { sessionId: session._id, code: plainCode, expiresAt };
  }

  async getLiveSession(classId, teacherId) {
    const session = await AttendanceSession.findOne({
      classId,
      active: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });
    if (!session) return { active: false };

    const markedCount = await Attendance.countDocuments({ sessionId: session._id });
    const plainCode = cache.get(`sessionCode_${session._id}`) || session.plainCode;
    return {
      active: true,
      sessionId: session._id,
      code: plainCode,
      expiresAt: session.expiresAt,
      startTime: session.startTime,
      markedCount,
    };
  }

  // ... other methods
}

module.exports = new TeacherService();