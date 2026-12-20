import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { verifyAuthToken } from '../utils/token.js';
import { AppError, asyncHandler } from './errorMiddleware.js';

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string') {
    throw new AppError('Authentication required.', 401);
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    throw new AppError('Authentication required.', 401);
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    throw new AppError('Invalid authorization header format.', 401);
  }

  return parts[1];
}

export const authMiddleware = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization);

  let decoded;
  try {
    decoded = verifyAuthToken(token);
  } catch (err) {
    if (
      err?.name === 'TokenExpiredError' ||
      err?.name === 'JsonWebTokenError' ||
      err?.name === 'NotBeforeError'
    ) {
      throw new AppError('Invalid or expired authentication token.', 401);
    }
    throw new AppError('Authentication service configuration error.', 500);
  }

  const sub = decoded?.sub;
  const userId = decoded?.userId;

  if (
    typeof sub !== 'string' ||
    typeof userId !== 'string' ||
    !mongoose.Types.ObjectId.isValid(sub) ||
    !mongoose.Types.ObjectId.isValid(userId) ||
    sub !== userId
  ) {
    throw new AppError('Invalid authentication token claims.', 401);
  }

  let user;
  try {
    user = await User.findById(sub).select('_id name email');
  } catch {
    throw new AppError('Internal server error.', 500);
  }

  if (!user) {
    throw new AppError('Authentication required. Account not found.', 401);
  }

  req.user = {
    _id: user._id,
    id: String(user._id),
    name: user.name,
    email: user.email,
  };

  next();
});
