import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { testConnection } from './db';
import authRoutes from './routes/auth';
import profileRoutes from './routes/profiles';
import postRoutes from './routes/posts';
import searchRoutes from './routes/search';
import shortlistRoutes from './routes/shortlists';
import portfolioFeedRoutes from './routes/portfolioFeed';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ============================================================
// Rate limiters
// ============================================================

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many attempts, please try again later.' },
});

const resendVerificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: { error: 'Too many resend requests, please try again later.' },
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many refresh requests.' },
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Too many requests, slow down.' },
});

// Apply rate limiters
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);
app.use('/api/auth/resend-verification', resendVerificationLimiter);
app.use('/api/auth/refresh', refreshLimiter);
app.use('/api/posts', writeLimiter);
app.use('/api/portfolio', writeLimiter);
app.use('/api/profiles', writeLimiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'GGConnect API is running' });
});

app.get('/health/db', async (req, res) => {
  try {
    const isConnected = await testConnection();
    if (isConnected) {
      res.json({ status: 'ok', message: 'Database connection successful' });
    } else {
      res.status(503).json({ status: 'error', message: 'Database connection failed' });
    }
  } catch (error) {
    res.status(503).json({ status: 'error', message: 'Database connection failed' });
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/shortlists', shortlistRoutes);
app.use('/api/portfolio', portfolioFeedRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
    const isConnected = await testConnection();
    if (isConnected) {
      console.log('✅ Database connected successfully');
    } else {
      console.error('❌ Database connection failed');
    }
  });
}

export default app;
