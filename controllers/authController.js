// src/controllers/authController.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const School = require('../models/School');
const ClassModel = require('../models/class');
const UserModel = require('../models/user');

const signup = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { name, email, password, schoolName, schoolAbbreviation, className } = req.body;
    if (!name || !email || !password || !schoolName || !schoolAbbreviation || !className) {
      return res.status(400).json({ msg: 'Missing required fields' });
    }

    // Check for duplicates
    const existingUser = await UserModel.findOne({ email }).session(session);
    if (existingUser) {
      await session.abortTransaction();
      return res.status(400).json({ msg: 'User already exists' });
    }
    const existingSchool = await School.findOne({ name: schoolName }).session(session);
    if (existingSchool) {
      await session.abortTransaction();
      return res.status(400).json({ msg: 'School already exists' });
    }

    // Create school
    const school = new School({ name: schoolName, abbreviation: schoolAbbreviation });
    await school.save({ session });

    // Create user (teacher as owner for this school)
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new UserModel({
      name,
      email,
      password: hashedPassword,
      role: 'owner',
      schoolId: school._id,
      approved: true  // Auto-approved since creating school
    });
    await user.save({ session });

    // Generate classCode
    const abbreviation = school.abbreviation.toUpperCase();
    let unique = false;
    let classCode;
    while (!unique) {
      const random = Math.floor(1000 + Math.random() * 9000);
      classCode = `${abbreviation}${random}`;
      const existingClass = await ClassModel.findOne({ classCode }).session(session);
      if (!existingClass) unique = true;
    }

    // Create class
    const classObj = new ClassModel({
      name: className,
      classCode,
      teacherId: user._id,
      schoolId: school._id
    });
    await classObj.save({ session });

    await session.commitTransaction();

    res.status(201).json({ msg: 'Signup complete, please login' });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

const approveTeacher = async (req, res, next) => {
  const { teacherId } = req.params;
  try {
    const teacher = await UserModel.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(404).json({ msg: 'Teacher not found' });
    }
    if (teacher.schoolId.toString() !== req.user.schoolId.toString()) {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    teacher.approved = true;
    await teacher.save();
    res.json({ msg: 'Teacher approved' });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ msg: 'Missing email or password' });
  }
  try {
    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    if (!user.approved && user.role === 'teacher') {
      return res.status(403).json({ msg: 'Account not approved' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    const payload = {
      id: user._id,
      schoolId: user.schoolId,
      role: user.role
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token });
  } catch (err) {
    next(err);
  }
};

module.exports = {
    login,
    signup,
    approveTeacher
}