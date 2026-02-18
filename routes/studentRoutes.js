// src/routes/studentRoutes.js
const express = require('express');
const studentRouter = express.Router();
const { createStudent } = require('../controllers/studentController');
const { authorizeRoles, protect } = require('../middlewares/auth');

studentRouter.post('/', protect, authorizeRoles('owner', 'teacher'), createStudent);

module.exports = studentRouter;