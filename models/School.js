// src/models/School.js
const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  abbreviation: { type: String, required: true, unique: true }
}, { timestamps: true });

module.exports = mongoose.model('School', schoolSchema);