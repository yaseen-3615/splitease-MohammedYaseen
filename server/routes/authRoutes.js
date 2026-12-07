import { Router } from 'express';
import {
  changePassword,
  getMe,
  googleAuth,
  login,
  logout,
  register,
  searchUsers,
  updateProfile,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateProfile);
router.put('/password', requireAuth, changePassword);
router.get('/users/search', requireAuth, searchUsers);

export default router;
