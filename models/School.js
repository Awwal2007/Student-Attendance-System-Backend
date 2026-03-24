// src/models/School.js
const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    abbreviation: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 4,
    },
    // **GEOFENCE: School's physical location for attendance validation**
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
    // **Default radius in meters for geofence (can be overridden per class)**
    defaultAllowedRadius: {
      type: Number,
      default: 200,
      min: 50,
      max: 5000,
    },
    // Contact & metadata
    contactEmail: {
      type: String,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    address: {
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

// **Index for active school lookups**
schoolSchema.index({ isActive: 1 });

module.exports = mongoose.model('School', schoolSchema);