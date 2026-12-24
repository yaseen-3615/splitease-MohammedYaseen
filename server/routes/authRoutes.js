import { Router } from 'express';
import {
  checkUsernameAvailability,
  deleteMe,
  getMe,
  getUsernameSuggestions,
  googleAuth,
  login,
  register,
  updateMe,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

const usernameLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 60,
  message: 'Too many username checks. Please try again shortly.',
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/google', authLimiter, googleAuth);
router.get('/me', authMiddleware, getMe);
router.put('/me', authMiddleware, updateMe);
router.delete('/me', authMiddleware, deleteMe);
router.get('/username/check', authMiddleware, usernameLimiter, checkUsernameAvailability);
router.get('/username/suggestions', authMiddleware, usernameLimiter, getUsernameSuggestions);

export default router;
