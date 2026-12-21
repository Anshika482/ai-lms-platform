import mongoose from 'mongoose';
import env from './env.js';

const RECONNECT_INTERVAL_MS = 5000;
let listenersRegistered = false;
let reconnectTimer = null;
let isShuttingDown = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('reconnected', () => {
    console.log(`MongoDB reconnected: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  mongoose.connection.on('error', (error) => {
    console.error(`MongoDB error: ${error.message}`);
  });
};

const scheduleReconnect = () => {
  if (isShuttingDown || reconnectTimer) return;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectDB();
  }, RECONNECT_INTERVAL_MS);
};

export const connectDB = async () => {
  registerConnectionListeners();

  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
    return mongoose.connection;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return mongoose.connection;
  } catch (error) {
    console.error(`MongoDB initial connection failed: ${error.message}`);
    scheduleReconnect();
    return null;
  }
};

export const disconnectDB = async () => {
  isShuttingDown = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

export const getDBStatus = () => {
  // 1 = connected, 2 = connecting, 0 = disconnected, 3 = disconnecting
  const state = mongoose.connection.readyState;
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return {
    connected: state === 1,
    status: states[state] || 'unknown',
  };
};
