// server.js
// Dream Tafsir Pro — Main Express Server
// Entry point: loads env vars, wires middleware, mounts routes

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const interpretRoutes = require('./routes/interpret');
const walletRoutes = require('./routes/wallet');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Security Middleware ───────────────────────────────────

// Helmet sets various HTTP security headers
app.use(helmet());

// CORS — allow your Flutter app's domain
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || '*',
      'http://localhost:3000',
      'http://localhost:8080',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: '10kb' })); // Limit body size
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ── Rate Limiting ─────────────────────────────────────────

// General API rate limit
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

// Stricter limit for interpretations
const interpretLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30,
  message: { error: 'Interpretation limit reached. Please try again in 1 hour.' },
});

app.use('/api/', generalLimiter);
app.use('/api/register', authLimiter);
app.use('/api/login', authLimiter);
app.use('/api/interpret', interpretLimiter);

// ── Routes ────────────────────────────────────────────────

app.use('/api', authRoutes);          // /api/register, /api/login, /api/user
app.use('/api', interpretRoutes);     // /api/interpret, /api/interpretations
app.use('/api', walletRoutes);        // /api/fund-wallet, /api/transactions

// ── Health Check ──────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'Dream Tafsir Pro API',
    timestamp: new Date().toISOString(),
  });
});

// ── Root ──────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Dream Tafsir Pro API — بسم الله',
    version: '1.0.0',
    docs: '/health',
  });
});

// ── 404 Handler ───────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found.` });
});

// ── Global Error Handler ──────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[UNHANDLED ERROR]', err);
  res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
});

// ── Start Server ──────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║   Dream Tafsir Pro API — Running      ║
  ║   Port: ${PORT}                          ║
  ║   Environment: ${process.env.NODE_ENV || 'development'}              ║
  ╚═══════════════════════════════════════╝
  `);
});

module.exports = app;