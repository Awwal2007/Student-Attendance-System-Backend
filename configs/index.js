// src/configs/index.js
const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  // **Server & Environment**
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,

  // **Database**
  mongoUri: process.env.MONGODB_URI,

  // **JWT**
  jwtSecret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  jwtExpire: process.env.JWT_EXPIRE || '7d',

  // **Encryption**
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 10,

  // **Geofence (defaults, can be overridden per school)**
  schoolLatitude: parseFloat(process.env.SCHOOL_LATITUDE) || 28.6139,
  schoolLongitude: parseFloat(process.env.SCHOOL_LONGITUDE) || 77.209,
  allowedRadius: parseInt(process.env.ALLOWED_RADIUS, 10) || 200,

  // **Attendance Grace Period (minutes within which a student is marked "present")**
  presentWindowMinutes: parseInt(process.env.PRESENT_WINDOW_MINUTES, 10) || 5,

  // **Session Duration (minutes before auto-marking absent)**
  sessionDurationMinutes: parseInt(process.env.SESSION_DURATION_MINUTES, 10) || 10,

  // **Logging**
  logLevel: process.env.LOG_LEVEL || 'info',
  logFile: process.env.LOG_FILE || 'logs/app.log',

  // **Email (for notifications)**
  smtpHost: process.env.SMTP_HOST,
  smtpPort: parseInt(process.env.SMTP_PORT, 10) || 587,
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  smtpFrom: process.env.SMTP_FROM || 'noreply@attendance.local',
};