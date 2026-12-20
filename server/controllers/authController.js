import { OAuth2Client } from 'google-auth-library';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { User } from '../models/User.js';
import { signAuthToken } from '../utils/token.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

let cachedGoogleClient = null;
let cachedGoogleClientId = '';

function getGoogleClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  if (!clientId) {
    throw new AppError('Google Sign-In is not configured on the server.', 503);
  }
  if (!cachedGoogleClient || cachedGoogleClientId !== clientId) {
    cachedGoogleClient = new OAuth2Client(clientId);
    cachedGoogleClientId = clientId;
  }
  return { client: cachedGoogleClient, clientId };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  const trimmedName = String(name || '').trim();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedName || trimmedName.length < 2) {
    throw new AppError('Name is required and must be at least 2 characters.', 400);
  }

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  if (!PASSWORD_COMPLEXITY_REGEX.test(rawPassword)) {
    throw new AppError(
      'Password must be at least 8 characters and include uppercase, lowercase, and a number.',
      400
    );
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('Email is already registered.', 409);
  }

  const user = await User.create({
    name: trimmedName,
    email: normalizedEmail,
    password: rawPassword,
  });

  const token = signAuthToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = typeof password === 'string' ? password : '';

  if (!normalizedEmail || !rawPassword) {
    throw new AppError('Email and password are required.', 400);
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(rawPassword);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.body || {};
  if (typeof credential !== 'string' || !credential.trim()) {
    throw new AppError('Google ID token credential is required.', 400);
  }

  const { client, clientId } = getGoogleClient();

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential.trim(),
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Invalid or expired Google sign-in token.', 401);
  }

  if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
    throw new AppError('Google account email could not be verified.', 401);
  }

  const normalizedEmail = String(payload.email).trim().toLowerCase();
  const googleSub = String(payload.sub);
  const rawName = String(payload.name || normalizedEmail.split('@')[0] || 'User').trim();
  const safeName = rawName.length < 2 ? `${rawName} User`.slice(0, 60) : rawName.slice(0, 60);

  let user = await User.findOne({
    $or: [{ googleId: googleSub }, { email: normalizedEmail }],
  }).select('+googleId');

  if (!user) {
    user = await User.create({
      name: safeName,
      email: normalizedEmail,
      authProvider: 'google',
      googleId: googleSub,
    });
  } else if (!user.googleId) {
    user.googleId = googleSub;
    await user.save();
  }

  const token = signAuthToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const safeUser =
    typeof req.user.toSafeJSON === 'function'
      ? req.user.toSafeJSON()
      : {
          id: req.user.id || String(req.user._id),
          name: req.user.name,
          email: req.user.email,
        };

  res.status(200).json({
    success: true,
    user: safeUser,
  });
});
