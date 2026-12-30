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

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE']
  }
});

const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-App-Version']
}));
app.use(express.json({ limit: '1mb' }));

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
  server.listen(PORT, () => {
    console.log(`🎵 EraSpin Server running on http://localhost:${PORT}`);
    console.log(`🔌 WebSockets listening on port ${PORT}`);
  });
}

start();
