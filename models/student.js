// src/models/student.js
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    // **UID format: SCH-{ABBR}-{0001} — unique, auto-generated, never changes**
    uid: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      match: /^SCH-[A-Z0-9]+-\d{4}$/,
    },
    // **Class this student is enrolled in**
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true,
    },
    // **School (denormalized from class for faster queries & multi-tenancy enforcement)**
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    // **Roll number / enrollment number**
    rollNumber: {
      type: String,
      trim: true,
      maxlength: 20,
    },
    // **Optional metadata**
    parentEmail: {
      type: String,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    parentPhone: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// **Compound Index: find all students in a class**
studentSchema.index({ classId: 1, isActive: 1 });

// **Compound Index: find all students in a school (multi-tenancy)**
studentSchema.index({ schoolId: 1, isActive: 1 });

module.exports = mongoose.model('Student', studentSchema);