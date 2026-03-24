// src/controllers/classController.js
const Class = require('../models/class');
const School = require('../models/School');

exports.createClass = async (req, res, next) => {
  const { name } = req.body;
  const { schoolId, id: teacherId } = req.user;
  if (!name) {
    return res.status(400).json({ msg: 'Name is required' });
  }
  try {
    const school = await School.findById(schoolId);
    if (!school) {
      return res.status(404).json({ msg: 'School not found' });
    }
    const abbreviation = school.abbreviation.toUpperCase();
    let unique = false;
    let classCode;
    while (!unique) {
      const random = Math.floor(1000 + Math.random() * 9000);
      classCode = `${abbreviation}${random}`;
      const existing = await Class.findOne({ classCode });
      if (!existing) unique = true;
    }
    const classObj = new Class({ name, classCode, teacherId, schoolId });
    await classObj.save();
    res.status(201).json(classObj);
  } catch (err) {
    next(err);
  }
};