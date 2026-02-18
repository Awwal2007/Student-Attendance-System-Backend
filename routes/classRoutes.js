// src/routes/classRoutes.js
const express = require('express');
const classRouter = express.Router();
const {createClass} = require('../controllers/classController');
const { authorizeRoles, protect } = require('../middlewares/auth');

classRouter.post('/', protect, authorizeRoles('owner', 'teacher'), createClass);

module.exports = classRouter;