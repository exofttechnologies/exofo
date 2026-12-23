require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();

// Trust single reverse proxy (e.g. Nginx on AWS EC2) without allowing IP spoofing
app.set('trust proxy', 1);

// ── Database ───────────────────────────────────────────────────────────────────
connectDB();

// ── Security Middleware ────────────────────────────────────────────────────────
app.use(helmet());

// CORS — allow frontend origin
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'https://exofo.exofttechnologies.com',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://localhost:4173', // Vite preview
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, Postman, mobile)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-employee-id'],
  })
);

// Body parsers (allow up to 15mb for base64 project document uploads)
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Request logger — prints every API request, status code, and duration to the terminal
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') return next();
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
    const status = res.statusCode;
    const tag = status >= 500 ? 'ERR' : status >= 400 ? 'WARN' : 'OK';
    console.log(`[${ts}] [${tag}] ${req.method} ${req.originalUrl} ${status} (${ms}ms)`);
  });
  next();
});

// Global API rate limiting — skips OPTIONS preflight, /api/health, and POST /api/auth/login (uses dedicated login limiters)
const isProduction = process.env.NODE_ENV === 'production';
const globalLimiter = rateLimit({
  windowMs: Number(process.env.API_RATE_LIMIT_WINDOW_MS) || 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_MAX) || (isProduction ? 300 : 1000),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    if (req.method === 'OPTIONS') return true;
    const cleanPath = req.originalUrl.split('?')[0].replace(/\/+$/, '');
    if (cleanPath === '/api/health') return true;
    return req.method === 'POST' && cleanPath === '/api/auth/login';
  },
  message: { success: false, message: 'Too many requests. Please slow down.' },
});

// Login rate limiters — count ONLY failed attempts (successful logins, /me, /logout, and 5xx outages never lock out)
const authWindowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000;
const authWindowMin = Math.max(1, Math.ceil(authWindowMs / 60000));
const shouldSkipCount = (req, res) => res.statusCode < 400 || res.statusCode === 429 || res.statusCode >= 500;

// Per IP + account limiter — prevents one user's typos from locking out other users on the same network
const loginAccountLimiter = rateLimit({
  windowMs: authWindowMs,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 15,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  requestWasSuccessful: shouldSkipCount,
  skip: (req) => req.method === 'OPTIONS',
  keyGenerator: (req) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const rawId = typeof req.body?.loginId === 'string' ? req.body.loginId.trim().toLowerCase() : '';
    return rawId ? `${ip}:${rawId}` : ip;
  },
  message: {
    success: false,
    message: `Too many failed login attempts for this account. Please wait ${authWindowMin} minutes before trying again.`,
  },
});

// Broad per-IP safety net against credential stuffing across many accounts
const loginIpLimiter = rateLimit({
  windowMs: authWindowMs,
  max: Number(process.env.AUTH_IP_RATE_LIMIT_MAX) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  requestWasSuccessful: shouldSkipCount,
  skip: (req) => req.method === 'OPTIONS',
  message: {
    success: false,
    message: `Too many failed login attempts from this network. Please wait ${authWindowMin} minutes before trying again.`,
  },
});

app.use('/api', globalLimiter);

// ── Routes ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', loginIpLimiter, loginAccountLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/todos', require('./routes/todos'));

// Health check
app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    success: true,
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// ── 404 Handler ────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// ── Global Error Handler ───────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.stack || err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
});

// ── Start ──────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Exofo Backend running on http://localhost:${PORT}`);
  console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Auth API    : http://localhost:${PORT}/api/auth\n`);
});

