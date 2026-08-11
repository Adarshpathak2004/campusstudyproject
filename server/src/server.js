import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { initSocket } from './config/socket.js';

// Route imports
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import groupRoutes from './routes/group.routes.js';
import chatRoutes from './routes/chat.routes.js';
import sessionRoutes from './routes/session.routes.js';
import adminRoutes from './routes/admin.routes.js';
import uploadRoutes from './routes/upload.routes.js';

import { errorHandler } from './middleware/error.middleware.js';

dotenv.config();

// Ensure the database connection is established only once
connectDB();

const app = express();
const httpServer = createServer(app);

// CLIENT_URL may be a comma-separated list, since a single frontend deploy
// (e.g. on Vercel) can have several valid aliases pointing at the same site.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

console.log('[cors] allowedOrigins:', JSON.stringify(allowedOrigins));

const corsOriginCheck = (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin)) {
    callback(null, true);
  } else {
    console.log('[cors] rejected origin:', JSON.stringify(origin));
    callback(new Error('Not allowed by CORS'));
  }
};

// Initialize Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: corsOriginCheck,
    methods: ['GET', 'POST'],
  },
});

// Make io accessible in routes
app.set('io', io);

// Middleware
app.use(cors({ origin: corsOriginCheck, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', message: 'Server running' }));

// Render default health check path
app.get('/health', (req, res) => res.json({ status: 'ok', message: 'Server running' }));

// Root health check for hosting platforms
app.get('/', (req, res) => res.json({ status: 'ok', message: 'Server running' }));

// Chrome DevTools compatibility endpoint (harmless 404)
app.get('/.well-known/appspecific/*', (req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler (must be last)
app.use(errorHandler);

// Initialize Socket.IO handlers
initSocket(io);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
