// src/routes/authRoutes.js
const express = require('express');
const authRouter = express.Router();

const { approveTeacher, login, signup } = require('../controllers/authController');
const { authorizeRoles, protect } = require('../middlewares/auth');

authRouter.post('/signup', signup);
authRouter.post('/approve-teacher/:teacherId', protect, authorizeRoles('owner'), approveTeacher);
authRouter.post('/login', login);

module.exports = authRouter;