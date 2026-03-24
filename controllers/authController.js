// src/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/user');
const School = require('../models/School');
<<<<<<< HEAD
const Class = require('../models/class');
const logger = require('../utils/logger');
=======
const ClassModel = require('../models/class');
const UserModel = require('../models/user');
>>>>>>> 41af57bdd2bed7f8c6596a753374516a480c30b9

/**
 * Signup: Create new school + owner user + initial class
 * Only used for first-time school onboarding
 * Uses MongoDB transaction to ensure atomicity
 */
const signup = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      name,
      email,
      password,
      schoolName,
      schoolAbbreviation,
      schoolLatitude,
      schoolLongitude,
      className,
    } = req.body;

    // **Validate all required fields**
    if (!name || !email || !password || !schoolName || !schoolAbbreviation || !className) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, email, password, schoolName, schoolAbbreviation, className',
      });
    }

<<<<<<< HEAD
    // **Validate email format**
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
    }

    // **Check for duplicate email (case-insensitive)**
    const existingUser = await User.findOne({ email: email.toLowerCase() }).session(session);
=======
    // Check for duplicates
    const existingUser = await UserModel.findOne({ email }).session(session);
>>>>>>> 41af57bdd2bed7f8c6596a753374516a480c30b9
    if (existingUser) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    // **Check for duplicate school name**
    const existingSchool = await School.findOne({ name: schoolName }).session(session);
    if (existingSchool) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'School name already exists',
      });
    }

    // **Check for duplicate school abbreviation**
    const dupeAbbrev = await School.findOne({
      abbreviation: schoolAbbreviation.toUpperCase(),
    }).session(session);
    if (dupeAbbrev) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'School abbreviation already in use',
      });
    }

    // **Create school with geofence coordinates**
    const school = new School({
      name: schoolName.trim(),
      abbreviation: schoolAbbreviation.toUpperCase().trim(),
      latitude: schoolLatitude || 28.6139,
      longitude: schoolLongitude || 77.209,
      defaultAllowedRadius: 200,
      isActive: true,
    });
    await school.save({ session });

<<<<<<< HEAD
    // **Hash password with bcrypt (rounds=10)**
    const hashedPassword = await bcrypt.hash(password, 10);

    // **Create user as schooladmin (owns this school)**
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
=======
    // Create user (teacher as owner for this school)
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new UserModel({
      name,
      email,
>>>>>>> 41af57bdd2bed7f8c6596a753374516a480c30b9
      password: hashedPassword,
      role: 'schooladmin', // **Owner has schooladmin role**
      schoolId: school._id,
      approved: true, // **Auto-approve owner**
      isActive: true,
    });
    await user.save({ session });

    // **Generate unique class code**
    let classCode;
    let unique = false;
    while (!unique) {
      const random = Math.floor(100000 + Math.random() * 900000);
      classCode = `${school.abbreviation.toUpperCase()}${random}`;
      const existingClass = await Class.findOne({ classCode }).session(session);
      if (!existingClass) unique = true;
    }

    // **Create initial class**
    const classObj = new Class({
      name: className.trim(),
      classCode: classCode.toUpperCase(),
      teacherId: user._id,
      schoolId: school._id,
      latitude: schoolLatitude || 28.6139,
      longitude: schoolLongitude || 77.209,
      allowedRadius: 200,
      isActive: true,
    });
    await classObj.save({ session });

    await session.commitTransaction();

    logger.info(`School registered: ${schoolName} by ${email}`);

    res.status(201).json({
      success: true,
      message: 'School and admin account created. Please log in.',
      school: {
        id: school._id,
        name: school.name,
        abbreviation: school.abbreviation,
      },
    });
  } catch (err) {
    await session.abortTransaction();
    logger.error(`Signup error: ${err.message}`);
    next(err);
  } finally {
    session.endSession();
  }
};

/**
 * Login: Authenticate user and return JWT token
 * Token payload: { id, schoolId, role, iat, exp }
 */
const login = async (req, res, next) => {
  try {
<<<<<<< HEAD
    const { email, password } = req.body;

    // **Validate input**
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
=======
    const teacher = await UserModel.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(404).json({ msg: 'Teacher not found' });
>>>>>>> 41af57bdd2bed7f8c6596a753374516a480c30b9
    }

    // **Find user (explicitly select password field)**
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate('schoolId', 'name abbreviation isActive');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // **Check if user is active**
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is disabled',
      });
    }

    // **Check if teacher is approved (schooladmin/superadmin always approved)**
    if (user.role === 'teacher' && !user.approved) {
      return res.status(403).json({
        success: false,
        message: 'Account not yet approved by school admin',
      });
    }

    // **Check if school is active**
    if (!user.schoolId.isActive) {
      return res.status(403).json({
        success: false,
        message: 'School is inactive',
      });
    }

    // **Verify password**
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      logger.warn(`Failed login attempt for ${email}`);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // **Update last login timestamp**
    user.lastLogin = new Date();
    await user.save();

    // **Generate JWT token (expires in 7 days)**
    const payload = {
      id: user._id,
      schoolId: user.schoolId._id,
      role: user.role,
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key', {
      expiresIn: '7d',
    });

    logger.info(`User logged in: ${email} (${user.role})`);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        schoolId: user.schoolId._id,
        schoolName: user.schoolId.name,
      },
    });
  } catch (err) {
    logger.error(`Login error: ${err.message}`);
    next(err);
  }
};

/**
 * Approve teacher: School admin approves pending teachers
 * Only schooladmin can approve teachers in their school
 */
const approveTeacher = async (req, res, next) => {
  try {
<<<<<<< HEAD
    const { teacherId } = req.params;

    // **Validate ObjectId**
    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid teacher ID format',
      });
=======
    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
>>>>>>> 41af57bdd2bed7f8c6596a753374516a480c30b9
    }

    const teacher = await User.findById(teacherId);

    if (!teacher || teacher.role !== 'teacher') {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }

    // **School isolation: only approve teachers in your school**
    if (teacher.schoolId.toString() !== req.user.schoolId.toString()) {
      logger.warn(
        `Unauthorized approval attempt: user ${req.user.id} tried to approve teacher ${teacherId} from different school`
      );
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve teachers from another school',
      });
    }

    if (teacher.approved) {
      return res.status(400).json({
        success: false,
        message: 'Teacher is already approved',
      });
    }

    teacher.approved = true;
    await teacher.save();

    logger.info(`Teacher ${teacher.email} approved by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Teacher approved successfully',
      teacher: {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email,
      },
    });
  } catch (err) {
    logger.error(`Approve teacher error: ${err.message}`);
    next(err);
  }
};

module.exports = {
  signup,
  login,
  approveTeacher,
};