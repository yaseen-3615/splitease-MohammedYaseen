import bcrypt from 'bcryptjs';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { User } from '../models/User.js';
import { setAuthCookie, signAuthToken } from '../utils/token.js';

const BCRYPT_ROUNDS = 12;

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  const trimmedName = String(name || '').trim();
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!trimmedName) {
    throw new AppError('Name is required.', 400);
  }
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (!password || String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(String(password), BCRYPT_ROUNDS);
  const user = await User.create({
    name: trimmedName,
    email: normalizedEmail,
    passwordHash,
  });

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(String(password), user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.body || {};
  if (!credential) {
    throw new AppError('Google ID credential token is required.', 400);
  }

  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
  );
  if (!response.ok) {
    throw new AppError('Invalid Google credential token.', 401);
  }

  const payload = await response.json();
  const configuredClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (configuredClientId && payload.aud !== configuredClientId) {
    throw new AppError('Google token audience mismatch.', 401);
  }

  if (!payload.email || payload.email_verified !== 'true') {
    throw new AppError('Verified Google email is required.', 401);
  }

  const normalizedEmail = payload.email.toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    user = await User.create({
      name: payload.name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      googleId: payload.sub,
      avatarUrl: payload.picture || null,
    });
  } else if (!user.googleId) {
    user.googleId = payload.sub;
    if (!user.avatarUrl && payload.picture) {
      user.avatarUrl = payload.picture;
    }
    await user.save();
  }

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('spliteasy_token');
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, username, phone, upiId, upiQrDataUrl } = req.body || {};
  const user = req.user;

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (!trimmed) throw new AppError('Name cannot be empty.', 400);
    user.name = trimmed;
  }

  if (username !== undefined) {
    const normalized = String(username).trim().toLowerCase().replace(/^@/, '');
    if (normalized) {
      if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
        throw new AppError('Invalid username format.', 400);
      }
      const existing = await User.findOne({ username: normalized, _id: { $ne: user._id } });
      if (existing) {
        throw new AppError('This username is already taken.', 409);
      }
      user.username = normalized;
    } else {
      user.username = undefined;
    }
  }

  if (phone !== undefined) user.phone = String(phone).trim();
  if (upiId !== undefined) user.upiId = String(upiId).trim();
  if (upiQrDataUrl !== undefined) user.upiQrDataUrl = String(upiQrDataUrl);

  await user.save();
  res.status(200).json({
    success: true,
    user: user.toJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Password changes are not supported for Google-only accounts.', 400);
  }

  const isMatch = await bcrypt.compare(String(currentPassword || ''), user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  user.passwordHash = await bcrypt.hash(String(newPassword), BCRYPT_ROUNDS);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export const searchUsers = asyncHandler(async (req, res) => {
  const raw = String(req.query.q || '').trim().replace(/^@/, '');
  if (!raw) {
    return res.status(200).json({ success: true, users: [] });
  }

  const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');

  const users = await User.find({
    $or: [{ name: regex }, { username: regex }, { phone: regex }],
  })
    .limit(8)
    .select('name username phone avatarUrl');

  res.status(200).json({
    success: true,
    users: users.map((u) => u.toJSON()),
  });
});
