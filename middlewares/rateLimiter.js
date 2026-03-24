// src/middlewares/rateLimiter.js
const rateLimit = require('express-rate-limit');

// **Stricter limit for attendance marking endpoint (3 attempts per minute per IP)**
// Prevents brute force attacks and spam
const attendanceLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 3, // 3 requests max per IP per windowMs
  message: 'Too many attendance marking attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // **Don't rate limit health checks or errors that aren't actual consumption**
    return false;
  },
});

// **Standard API rate limiter (100 requests per 15 minutes per IP)**
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// **Auth endpoints specific limiter (5 attempts per 15 minutes per IP)**
// Prevents password brute forcing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // **Only count failed attempts**
});

module.exports = {
  attendanceLimiter,
  apiLimiter,
  authLimiter,
};
