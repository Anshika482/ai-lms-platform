import app from './app.js';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

const httpServer = app.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  console.log('[Startup Diagnostics]', {
    NODE_ENV: process.env.NODE_ENV || 'undefined',
    DEMO_SERVICE_TRUE: process.env.DEMO_SERVICE === 'true',
    DEMO_MODE_ENABLED_TRUE: process.env.DEMO_MODE_ENABLED === 'true',
    DEMO_MONGODB_URI_PRESENT: Boolean((process.env.DEMO_MONGODB_URI || '').trim()),
    MONGODB_URI_PRESENT: Boolean((process.env.MONGODB_URI || '').trim()),
    demoServiceMode: env.demoServiceMode,
    selectedMongoConfig: env.demoServiceMode ? 'demo' : 'normal',
  });
});

connectDB();

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down gracefully...`);

  httpServer.close(async () => {
    try {
      await disconnectDB();
      console.log('HTTP server and database connection closed.');
      process.exit(0);
    } catch (error) {
      console.error(`Error during shutdown: ${error.message}`);
      process.exit(1);
    }
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
