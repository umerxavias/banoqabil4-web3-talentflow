import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { connectDB } from './config/database';
import { logger } from './middlewares/logger';
import { errorHandler } from './middlewares/errorHandler';
import { generalLimiter, authLimiter, createUpdateLimiter, deleteLimiter, passwordChangeLimiter, testSubmitLimiter } from './middlewares/rateLimiter';

import authRoutes from './routes/auth';
import companyRoutes from './routes/company';
import jobRoutes from './routes/job';
import assessmentRoutes from './routes/assessment';
import applicationRoutes from './routes/application';
import testResultRoutes from './routes/testResult';
import employeeRoutes from './routes/employee';
import dashboardRoutes from './routes/dashboard';
import uploadRoutes from './routes/upload';

const app = express();
const PORT = process.env.PORT || 5001;

// Security middleware - Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  frameguard: {
    action: 'deny',
  },
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin',
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: true,
  noSniff: true,
  xssFilter: true,
}));

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : ['http://localhost:8080', 'http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(logger);

// Apply general rate limiter to all routes
app.use(generalLimiter);

connectDB();

// Auth routes (rate limiting applied per-route in auth.ts)
app.use('/api/auth', authRoutes);

// Company routes with create/update limiting
app.use('/api/companies', createUpdateLimiter, companyRoutes);

// Job routes with create/update limiting
app.use('/api/jobs', createUpdateLimiter, jobRoutes);

// Assessment routes with create/update limiting
app.use('/api/assessments', createUpdateLimiter, assessmentRoutes);

// Application routes
app.use('/api/applications', applicationRoutes);

// Test routes with submission limiting
app.use('/api/tests', testSubmitLimiter, testResultRoutes);

// Employee routes with create/update limiting
app.use('/api/employees', createUpdateLimiter, employeeRoutes);

// Dashboard routes
app.use('/api/dashboard', dashboardRoutes);

// Upload routes
app.use('/api/upload', uploadRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path });
});

// Error handling middleware (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
