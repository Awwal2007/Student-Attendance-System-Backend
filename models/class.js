// src/models/class.js
const mongoose = require('mongoose');

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    // **Unique code per class used to start attendance sessions**
    classCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    // **Teacher who owns/manages this class**
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // **School this class belongs to (enforces multi-tenancy)**
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    // **Geofence coordinates (can override school defaults)**
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    // **Allowed radius in meters for this class (defaults to school default)**
    allowedRadius: {
      type: Number,
      default: 200,
      min: 50,
      max: 5000,
    },
    // **Class metadata**
    section: {
      type: String,
      trim: true,
      maxlength: 10,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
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

// **Compound Index: find all classes for a school**
classSchema.index({ schoolId: 1, isActive: 1 });

// **Compound Index: find all active classes by teacher**
classSchema.index({ teacherId: 1, isActive: 1 });

module.exports =
  mongoose.models.Class || mongoose.model('Class', classSchema);