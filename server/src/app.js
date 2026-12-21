import express from 'express';
import cors from 'cors';
import env from './config/env.js';
import apiRoutes from './routes/index.js';
import healthRoutes from './routes/healthRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

const allowedOrigins = [
  env.clientUrl.replace(/\/$/, ''),
  ...(env.nodeEnv === 'development' ? ['http://localhost:5173', 'http://localhost:5174'] : []),
];

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(express.json());

// API routes
app.use('/api/v1', apiRoutes);
app.use('/api/health', healthRoutes);

// 404 and centralized error handling
app.use(notFound);
app.use(errorHandler);

export default app;
