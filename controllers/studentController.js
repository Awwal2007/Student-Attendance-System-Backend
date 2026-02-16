// src/controllers/studentController.js

const studentModel = require("../models/student");


const createStudent = async (req, res, next) => {
  const { name, classId } = req.body;
  const schoolId = req.user.schoolId;
  if (!name || !classId) {
    return res.status(400).json({ msg: 'Name and classId required' });
  }
  try {
    const count = await Student.countDocuments({ schoolId });
    const nextNumber = count + 1;
    const uid = `STU-${String(nextNumber).padStart(4, '0')}`;
    const student = new studentModel({ name, uid, classId, schoolId });
    await student.save();
    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
};

module.exports = {
    createStudent
}