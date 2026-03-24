// src/models/user.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      index: true, // **Fast lookups by email during login**
    },
    password: {
      type: String,
      required: true,
      select: false, // **Never send password in queries by default**
    },
    // **Role determines permissions: superadmin (all schools), schooladmin (one school), teacher (one school)**
    role: {
      type: String,
      enum: ['superadmin', 'schooladmin', 'teacher'],
      default: 'teacher',
      index: true, // **Fast role-based queries**
    },
    // **School ID: mandatory for all users (even superadmin in practice associates with primary school)**
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true, // **Multi-tenancy: all queries filtered by schoolId**
    },
    // **Teacher approval workflow (only for 'teacher' role)**
    approved: {
      type: Boolean,
      default: false,
      index: true,
    },
    lastLogin: {
      type: Date,
      default: null,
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

// **Compound Index: fast lookup by email + school to prevent duplicates per school**
userSchema.index({ email: 1, schoolId: 1 }, { unique: true });

// **Compound Index: find all unapproved teachers in a school**
userSchema.index({ schoolId: 1, role: 1, approved: 1 });

// **Ensure password is never leaked in error responses**
userSchema.post('save', function (doc) {
  delete doc.password;
});

module.exports = mongoose.model('User', userSchema);