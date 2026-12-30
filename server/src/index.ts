import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import { apiRouter } from './routes/api.js';
import { authRouter } from './routes/auth.js';
import { socialRouter } from './routes/social.js';
import { adminRouter } from './routes/admin.js';
import { storeRouter } from './routes/store.js';
import { quizRouter } from './routes/quiz.js';
import { setupGameSockets } from './sockets/gameSocket.js';
import { startPushScheduler } from './services/pushScheduler.js';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const ALLOWED_CORS_ORIGINS = new Set([
  'https://eraspin.app',
  'https://www.eraspin.app',
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
]);

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true; // Native mobile / server-to-server / curl without Origin
  if (ALLOWED_CORS_ORIGINS.has(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.eraspin\.app$/i.test(origin)) return true;
  if (/^http:\/\/localhost:\d{2,5}$/i.test(origin)) return true;
  return false;
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, cb) => cb(null, isAllowedOrigin(origin)),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

const PORT = process.env.PORT || 4000;

// Security headers for all HTTP responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

app.use(
  cors({
    origin: (origin, cb) => {
      if (isAllowedOrigin(origin)) return cb(null, true);
      return cb(new Error('Origen no permitido por CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-App-Version', 'X-App-Platform'],
  })
);
app.use(express.json({ limit: '512kb' }));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/social', socialRouter);
app.use('/api/admin', adminRouter);
app.use('/api/store', storeRouter);
app.use('/api/quiz', quizRouter);
app.use('/api', apiRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Setup WebSockets
setupGameSockets(io);

async function start() {
  await testConnection();
  startPushScheduler();
  server.listen(PORT, () => {
    console.log(`🎵 EraSpin Server running on http://localhost:${PORT}`);
    console.log(`🔌 WebSockets listening on port ${PORT}`);
  });
}

start();
