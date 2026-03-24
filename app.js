// src/app.js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const config = require('./configs');
const requestId = require('./middlewares/requestId');
const sanitize = require('./middlewares/sanitize');
const errorHandler = require('./middlewares/errorHandler');
const logger = require('./utils/logger');

// Routes
const authRoutes = require('./routes/authRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
// const teacherRoutes = require('./routes/teacherRoutes');
// const adminRoutes = require('./routes/adminRoutes');
// const studentRoutes = require('./routes/studentRoutes');

const app = express();

// ============ SECURITY & COMPRESSION ============

// **Helmet: Secure HTTP headers against common vulnerabilities**
app.use(helmet());

// **CORS: Allow only specified origins**
app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// **Compression: Gzip responses > 1kb**
app.use(compression());

// ============ BODY PARSING ============

// **Limit JSON body to 10kb (prevent large payload attacks)**
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ============ CUSTOM MIDDLEWARES ============

// **Request ID: inject unique ID for request tracing**
app.use(requestId);

// **Sanitize: remove XSS/injection vectors from all inputs**
app.use(sanitize);

// **Logging middleware**
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.id}`);
  next();
});

// ============ ROUTES ============

// **Health check endpoint**
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// **API v1 routes**
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
// app.use('/api/v1/teacher', teacherRoutes);
// app.use('/api/v1/admin', adminRoutes);
// app.use('/api/v1/student', studentRoutes);

// ============ 404 HANDLER ============

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// ============ GLOBAL ERROR HANDLER ============

// **Must be last middleware**
app.use(errorHandler);

module.exports = app;