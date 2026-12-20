const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');

dotenv.config();

const parseAllowedOrigins = () => {
  const raw = process.env.CORS_ORIGINS || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const createApp = () => {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();
  const isTest = process.env.NODE_ENV === 'test';

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
    })
  );
  app.use(express.json({ limit: '16kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTest,
    message: { message: 'Too many authentication attempts, please try again later' },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTest,
    message: { message: 'Too many requests, please try again later' },
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/user', apiLimiter, userRoutes);

  app.get('/health', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    if (!dbReady) {
      return res.status(503).json({ status: 'error', db: 'disconnected' });
    }
    return res.status(200).json({ status: 'ok', db: 'connected' });
  });

  app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'justone-api' });
  });

  app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ message: 'Invalid JSON payload' });
    }
    if (err?.message === 'Not allowed by CORS') {
      return res.status(403).json({ message: 'Origin not allowed' });
    }
    // eslint-disable-next-line no-console
    console.error('Unhandled API error:', err);
    return res.status(500).json({ message: 'Server error' });
  });

  return app;
};

const startServer = async () => {
  const PORT = process.env.PORT || 5000;
  const MONGO_URI = process.env.MONGO_URI;

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  await connectDB(MONGO_URI);
  const app = createApp();
  const server = app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on port ${PORT}`);
  });

  const shutdown = (signal) => {
    // eslint-disable-next-line no-console
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  return server;
};

if (require.main === module) {
  startServer().catch((error) => {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', error.message);
    process.exit(1);
  });
}

module.exports = {
  createApp,
  startServer,
};
