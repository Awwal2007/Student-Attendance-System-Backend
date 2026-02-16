// src/routes/studentRoutes.js
const express = require('express');
const studentRouter = express.Router();
const studentController = require('../controllers/studentController');
const { authorizeRoles, protect } = require('../middlewares/auth');

studentRouter.post('/', protect, authorizeRoles('owner', 'teacher'), studentController.createStudent);

module.exports = studentRouter;