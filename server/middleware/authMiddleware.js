import { User } from '../models/User.js';
import { verifyAuthToken } from '../utils/token.js';
import { AppError, asyncHandler } from './errorMiddleware.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;
  const cookieToken = req.cookies?.spliteasy_token || null;
  const token = bearerToken || cookieToken;

  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const decoded = verifyAuthToken(token);
  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('Authenticated user no longer exists.', 401);
  }

  req.user = user;
  next();
});
