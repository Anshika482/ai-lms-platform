import app from './app.js';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

const httpServer = app.listen(env.port, () => {
  console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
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
