import { Router } from 'express';
import { signup, login, changePassword, forgotPassword, resetPassword } from '../controllers/auth';
import { authenticate } from '../middlewares/auth';
import { passwordChangeLimiter, authLimiter } from '../middlewares/rateLimiter';

const router = Router();

// Apply strict auth limiter only to login and signup
router.post('/signup', authLimiter, signup);
router.post('/login', authLimiter, login);

// Password reset endpoints - no strict limiter
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Password change - requires authentication and has its own limiter
router.post('/change-password', authenticate, passwordChangeLimiter, changePassword);

export default router;
