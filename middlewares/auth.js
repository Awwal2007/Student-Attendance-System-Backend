// src/middlewares/auth.js
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

/**
 * Protect middleware: Verify JWT token and attach user to request
 * Extracts schoolId and role for downstream multi-tenancy checks
 */
const protect = (req, res, next) => {
  let token;

  // **Extract token from Authorization header**
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route',
    });
  }

  try {
    // **Verify token and decode payload**
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = decoded; // **{ id, schoolId, role, iat, exp }**
    next();
  } catch (err) {
    logger.warn(`Invalid token: ${err.message}`);
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route',
    });
  }
};

/**
 * Authorize middleware: Check if user has required role(s)
 * Must be used AFTER protect middleware
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(
        `Unauthorized role access: user ${req.user.id} (role: ${req.user.role}) tried to access ${req.method} ${req.path}`
      );
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized for this action. Required: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
};

/**
 * Restrict to school: Ensure user can only access their own school's data
 * **CRITICAL for multi-tenancy**: validates schoolId from JWT matches resource schoolId
 */
const restrictToSchool = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Not authenticated',
    });
  }

  // **Extract schoolId from route params (priority) or query**
  const resourceSchoolId = req.params.schoolId || req.query.schoolId;

  // **If no explicit schoolId in params, check if it's a school-specific endpoint**
  if (resourceSchoolId && resourceSchoolId !== req.user.schoolId.toString()) {
    logger.warn(
      `School isolation bypass attempt: user ${req.user.id} (school: ${req.user.schoolId}) tried to access school ${resourceSchoolId}`
    );
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this school',
    });
  }

  // **Attach schoolId to request for downstream queries**
  req.schoolId = req.user.schoolId;
  next();
};

module.exports = {
  protect,
  authorizeRoles,
  restrictToSchool,
};