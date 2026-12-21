import env from '../config/env.js';
import { getDBStatus } from '../config/db.js';

export const getHealth = (req, res) => {
  const db = getDBStatus();
  const statusCode = db.connected ? 200 : 503;

  res.status(statusCode).json({
    server: 'ok',
    database: db.status,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
};
