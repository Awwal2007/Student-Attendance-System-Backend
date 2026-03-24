// src/middlewares/errorHandler.js
const logger = require('../utils/logger');

/**
 * Global error handler middleware
 * Must be defined AFTER all other middlewares and routes
 * Error objects should have: status, message, details (optional)
 */
const errorHandler = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // **Log error details (don't expose internals to client)**
  logger.error({
    requestId: req.id,
    status,
    message,
    path: req.path,
    method: req.method,
    userId: req.user?.id || 'anonymous',
    stack: err.stack,
  });

  // **Mongoose validation errors**
  if (err.name === 'ValidationError') {
    const fields = Object.keys(err.errors);
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      details: fields.map((f) => ({
        field: f,
        message: err.errors[f].message,
      })),
    });
  }

  // **Mongoose duplicate key error**
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `${field} already exists`,
    });
  }

  // **JWT errors**
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
    });
  }

  // **Default error response (never expose internal details)**
  res.status(status).json({
    success: false,
    message: status >= 500 ? 'Internal server error' : message,
    // **In development, optionally include stack trace**
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
