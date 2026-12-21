import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { parseAllowedOrigins, validateEnv } from './config/env.js';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import expenseRoutes from './routes/legacyExpenseRoutes.js';
import peopleRoutes from './routes/peopleRoutes.js';
import { logError, logInfo, requestLogger } from './utils/logger.js';

const LOCAL_DEV_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function isOriginAllowed(origin, allowedOrigins, isProduction) {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized)) return true;
  if (!isProduction && allowedOrigins.length === 0 && LOCAL_DEV_ORIGIN_REGEX.test(normalized)) {
    return true;
  }
  return false;
}

const app = express();
const isProduction = (process.env.NODE_ENV || 'development').trim() === 'production';
const trustProxy =
  process.env.TRUST_PROXY === '1' ||
  process.env.TRUST_PROXY === 'true' ||
  isProduction;

app.disable('x-powered-by');
if (trustProxy) {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      const configuredOrigins = parseAllowedOrigins(
        process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || ''
      );
      if (isOriginAllowed(origin, configuredOrigins, isProduction)) {
        return callback(null, true);
      }
      return callback(new AppError('CORS origin not allowed.', 403));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id', 'Retry-After'],
    maxAge: 86400,
  })
);
app.use(requestLogger);
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

function stripMongoOperators(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      stripMongoOperators(obj[i]);
    }
    return obj;
  }
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      stripMongoOperators(obj[key]);
    }
  }
  return obj;
}

app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') stripMongoOperators(req.body);
  if (req.query && typeof req.query === 'object') stripMongoOperators(req.query);
  next();
});

app.get('/api/health', (_req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  const payload = {
    status: isDbConnected ? 'ok' : 'degraded',
    service: 'spliteasy-server',
    database: isDbConnected ? 'connected' : 'disconnected',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.floor(process.uptime()),
  };
  res.status(isDbConnected ? 200 : 503).json(payload);
});

app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/people', peopleRoutes);
app.use('/api/expenses', expenseRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let httpServer = null;
let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logInfo('Graceful shutdown initiated', { signal, exitCode });

  const forceExitTimer = setTimeout(() => {
    logError('Forced shutdown after timeout', { signal });
    process.exit(1);
  }, 10000);
  if (typeof forceExitTimer.unref === 'function') {
    forceExitTimer.unref();
  }

  try {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    logInfo('Graceful shutdown completed', { signal, exitCode });
    process.exit(exitCode);
  } catch (err) {
    logError('Error during graceful shutdown', { message: err.message });
    process.exit(1);
  }
}

async function startServer() {
  const env = validateEnv();
  await connectDatabase(env.mongoUri);

  httpServer = app.listen(env.port, () => {
    logInfo('SplitEasy API server started', {
      port: env.port,
      environment: env.nodeEnv,
      trustProxy: env.trustProxy,
    });
  });

  httpServer.requestTimeout = 30000;
  httpServer.headersTimeout = 35000;

  process.on('SIGTERM', () => shutdown('SIGTERM', 0));
  process.on('SIGINT', () => shutdown('SIGINT', 0));
  process.on('unhandledRejection', (reason) => {
    logError('Unhandled promise rejection', {
      message: reason instanceof Error ? reason.message : String(reason),
    });
    shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (err) => {
    logError('Uncaught exception', { message: err.message });
    shutdown('uncaughtException', 1);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('Failed to start SplitEasy server:', err.message);
    process.exit(1);
  });
}

export default app;
