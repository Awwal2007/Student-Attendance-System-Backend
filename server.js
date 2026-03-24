// src/server.js
const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./configs/database');
const config = require('./configs');
const logger = require('./utils/logger');
const cron = require('./cron/autoAbsent'); // Start cron job

/**
 * Connect to MongoDB and start Express server
 */
const startServer = async () => {
  try {
    // **Connect to MongoDB**
    await connectDB();

    // **Start Express server on configured port**
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.env} mode`);
    });

    // ============ GRACEFUL SHUTDOWN ============

    const gracefulShutdown = () => {
      logger.info('Received shutdown signal, gracefully closing...');

      server.close(async () => {
        try {
          // **Close MongoDB connection**
          await mongoose.connection.close(false);
          logger.info('MongoDB connection closed');

          process.exit(0);
        } catch (err) {
          logger.error(`Error closing MongoDB: ${err.message}`);
          process.exit(1);
        }
      });

      // **Force exit after 30 seconds**
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30 * 1000);
    };

    // **Listen for shutdown signals**
    process.on('SIGINT', gracefulShutdown);
    process.on('SIGTERM', gracefulShutdown);

    // ============ ERROR HANDLERS ============

    // **Unhandled promise rejections**
    process.on('unhandledRejection', (reason, promise) => {
      logger.error({
        event: 'UNHANDLED_REJECTION',
        reason: reason.message || reason,
        stack: reason.stack,
      });

      // **Close server gracefully**
      server.close(() => {
        process.exit(1);
      });
    });

    // **Uncaught exceptions**
    process.on('uncaughtException', (err) => {
      logger.error({
        event: 'UNCAUGHT_EXCEPTION',
        message: err.message,
        stack: err.stack,
      });

      process.exit(1);
    });
  } catch (err) {
    logger.error(`Server startup failed: ${err.message}`);
    process.exit(1);
  }
};

startServer();