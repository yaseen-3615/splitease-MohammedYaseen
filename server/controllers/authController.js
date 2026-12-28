import { OAuth2Client } from 'google-auth-library';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { GroupJoinRequest } from '../models/GroupJoinRequest.js';
import { User } from '../models/User.js';
import {
  buildUsernameCandidateList,
  isOwnerRole,
  PASSWORD_POLICY_REGEX,
  validateUsernameFormat,
} from '../utils/security.js';
import { signAuthToken } from '../utils/token.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPI_ID_REGEX = /^[\w.-]{2,}@[a-zA-Z]{2,}$/;
const UPI_QR_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_UPI_QR_LENGTH = 220000;
const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 8 characters and include uppercase, lowercase, a digit, and a special character (!@#$%&.).';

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

function serializeAuthUser(user) {
  const base =
    typeof user.toSafeJSON === 'function'
      ? user.toSafeJSON()
      : {
          id: user.id || String(user._id),
          name: user.name,
          email: user.email,
        };
  return {
    ...base,
    username: user.username || null,
    authProvider: user.authProvider || 'local',
    upiId: user.upiId || null,
    upiQrDataUrl: user.upiQrDataUrl || null,
  };
}

async function findAvailableUsernameSuggestions(baseInput, fallbackName, excludeUserId = null) {
  const candidates = buildUsernameCandidateList(baseInput, fallbackName);
  if (candidates.length === 0) return [];

  const normalizedList = candidates.map((c) => c.toLowerCase());
  const query = {
    normalizedUsername: { $in: normalizedList },
  };
  if (excludeUserId) {
    query._id = { $ne: excludeUserId };
  }

  const takenDocs = await User.find(query).select('normalizedUsername').lean();
  const takenSet = new Set(takenDocs.map((d) => d.normalizedUsername));

  return candidates.filter((c) => !takenSet.has(c.toLowerCase())).slice(0, 6);
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, username } = req.body || {};

  const trimmedName = String(name || '').trim();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
    throw new AppError('Name is required and must be between 2 and 60 characters.', 400);
  }

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  if (!PASSWORD_POLICY_REGEX.test(rawPassword)) {
    throw new AppError(PASSWORD_POLICY_MESSAGE, 400);
  }

  let validatedUsername = null;
  let normalizedUsername = undefined;
  if (username !== undefined && username !== null && String(username).trim() !== '') {
    const check = validateUsernameFormat(username);
    if (!check.valid) {
      throw new AppError(check.message, 400);
    }
    const taken = await User.findOne({ normalizedUsername: check.normalized }).select('_id');
    if (taken) {
      const suggestions = await findAvailableUsernameSuggestions(check.username, trimmedName);
      return res.status(409).json({
        success: false,
        message: 'That username is already taken.',
        suggestions,
      });
    }
    validatedUsername = check.username;
    normalizedUsername = check.normalized;
  }

  const existing = await User.findOne({ email: normalizedEmail }).select('_id');
  if (existing) {
    throw new AppError('Email is already registered.', 409);
  }

  const user = await User.create({
    name: trimmedName,
    email: normalizedEmail,
    password: rawPassword,
    ...(validatedUsername
      ? { username: validatedUsername, normalizedUsername }
      : {}),
  });

  const token = signAuthToken(user._id, 0);

  res.status(201).json({
    success: true,
    token,
    user: serializeAuthUser(user),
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

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password +tokenVersion'
  );
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(rawPassword);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user._id, user.tokenVersion || 0);

  res.status(200).json({
    success: true,
    token,
    user: serializeAuthUser(user),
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
  }).select('+googleId +tokenVersion');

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

  const token = signAuthToken(user._id, user.tokenVersion || 0);

  res.status(200).json({
    success: true,
    token,
    user: serializeAuthUser(user),
  });
});

export const checkUsernameAvailability = asyncHandler(async (req, res) => {
  const rawUsername = String(req.query.username || '');
  const check = validateUsernameFormat(rawUsername);

  if (!check.valid) {
    const suggestions = await findAvailableUsernameSuggestions(
      rawUsername,
      req.user?.name || 'member',
      req.user?._id || null
    );
    return res.status(200).json({
      success: true,
      valid: false,
      available: false,
      message: check.message,
      suggestions,
    });
  }

  const query = { normalizedUsername: check.normalized };
  if (req.user?._id) {
    query._id = { $ne: req.user._id };
  }

  const existing = await User.findOne(query).select('_id').lean();
  const available = !existing;

  const suggestions = available
    ? []
    : await findAvailableUsernameSuggestions(
        check.username,
        req.user?.name || 'member',
        req.user?._id || null
      );

  res.status(200).json({
    success: true,
    valid: true,
    available,
    message: available ? 'Username is available.' : 'That username is already taken.',
    suggestions,
  });
});

export const getUsernameSuggestions = asyncHandler(async (req, res) => {
  const base = String(req.query.base || req.user?.name || 'member');
  const suggestions = await findAvailableUsernameSuggestions(
    base,
    req.user?.name || 'member',
    req.user?._id || null
  );

  res.status(200).json({
    success: true,
    suggestions,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const user = await User.findById(req.user._id).select(
    '_id name email username authProvider upiId upiQrDataUrl'
  );
  if (!user) {
    throw new AppError('Authentication required. Account not found.', 401);
  }

  res.status(200).json({
    success: true,
    user: serializeAuthUser(user),
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const { name, email, username, currentPassword, newPassword, upiId, upiQrDataUrl } =
    req.body || {};
  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!user) {
    throw new AppError('Account not found.', 404);
  }

  let hasChanges = false;
  let passwordChanged = false;

  if (name !== undefined) {
    const trimmedName = String(name || '').trim();
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
      throw new AppError('Name must be between 2 and 60 characters.', 400);
    }
    if (trimmedName !== user.name) {
      user.name = trimmedName;
      hasChanges = true;
    }
  }

  if (email !== undefined) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      }).select('_id');
      if (existing) {
        throw new AppError('Email is already registered to another account.', 409);
      }
      user.email = normalizedEmail;
      hasChanges = true;
    }
  }

  if (username !== undefined) {
    const check = validateUsernameFormat(username);
    if (!check.valid) {
      throw new AppError(check.message, 400);
    }
    if (check.normalized !== user.normalizedUsername) {
      const existingUsername = await User.findOne({
        normalizedUsername: check.normalized,
        _id: { $ne: user._id },
      }).select('_id');
      if (existingUsername) {
        const suggestions = await findAvailableUsernameSuggestions(
          check.username,
          user.name,
          user._id
        );
        return res.status(409).json({
          success: false,
          message: 'That username is already taken.',
          suggestions,
        });
      }
      user.username = check.username;
      user.normalizedUsername = check.normalized;
      hasChanges = true;
    } else if (check.username !== user.username) {
      user.username = check.username;
      hasChanges = true;
    }
  }

  if (upiId !== undefined) {
    const trimmedUpi = upiId === null ? '' : String(upiId).trim();
    if (trimmedUpi && !UPI_ID_REGEX.test(trimmedUpi)) {
      throw new AppError('Please provide a valid UPI ID (e.g., name@upi).', 400);
    }
    const nextUpi = trimmedUpi || null;
    if (nextUpi !== (user.upiId || null)) {
      user.upiId = nextUpi;
      hasChanges = true;
    }
  }

  if (upiQrDataUrl !== undefined) {
    const rawQr = upiQrDataUrl === null ? '' : String(upiQrDataUrl).trim();
    if (rawQr) {
      if (rawQr.length > MAX_UPI_QR_LENGTH) {
        throw new AppError(
          'UPI QR image is too large. Please upload a smaller image (under ~150 KB).',
          400
        );
      }
      if (!UPI_QR_DATA_URL_REGEX.test(rawQr)) {
        throw new AppError('UPI QR must be a valid PNG, JPEG, or WebP image.', 400);
      }
    }
    const nextQr = rawQr || null;
    if (nextQr !== (user.upiQrDataUrl || null)) {
      user.upiQrDataUrl = nextQr;
      hasChanges = true;
    }
  }

  if (newPassword !== undefined && newPassword !== '') {
    const rawNewPassword = typeof newPassword === 'string' ? newPassword : '';
    if (!PASSWORD_POLICY_REGEX.test(rawNewPassword)) {
      throw new AppError(PASSWORD_POLICY_MESSAGE, 400);
    }

    if (user.password) {
      const rawCurrentPassword = typeof currentPassword === 'string' ? currentPassword : '';
      if (!rawCurrentPassword) {
        throw new AppError('Current password is required to change your password.', 400);
      }
      const isMatch = await user.comparePassword(rawCurrentPassword);
      if (!isMatch) {
        throw new AppError('Current password is incorrect.', 401);
      }
    }

    user.password = rawNewPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    passwordChanged = true;
    hasChanges = true;
  }

  if (hasChanges) {
    await user.save();
  }

  const responsePayload = {
    success: true,
    message: passwordChanged
      ? 'Password updated successfully. Other active sessions have been signed out.'
      : hasChanges
        ? 'Account details updated successfully.'
        : 'No changes to save.',
    user: serializeAuthUser(user),
  };

  if (passwordChanged) {
    responsePayload.token = signAuthToken(user._id, user.tokenVersion || 0);
  }

  res.status(200).json(responsePayload);
});

export const deleteMe = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const { currentPassword, confirmation } = req.body || {};
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('Account not found.', 404);
  }

  if (user.password) {
    const rawCurrentPassword = typeof currentPassword === 'string' ? currentPassword : '';
    if (!rawCurrentPassword) {
      throw new AppError('Current password is required to delete your account.', 400);
    }
    const isMatch = await user.comparePassword(rawCurrentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 401);
    }
  } else if (String(confirmation || '').trim() !== 'DELETE') {
    throw new AppError('Please type DELETE to confirm account deletion.', 400);
  }

  const userIdStr = String(user._id);
  const groups = await Group.find({ 'members.user': user._id });

  for (const group of groups) {
    const remainingMembers = group.members.filter((m) => String(m.user) !== userIdStr);

    if (remainingMembers.length === 0) {
      await Expense.deleteMany({ groupId: group._id });
      await GroupJoinRequest.deleteMany({ groupId: group._id });
      await Group.deleteOne({ _id: group._id });
      continue;
    }

    const hasActiveOwner = remainingMembers.some(
      (m) => isOwnerRole(m.role) && m.status === 'active'
    );

    if (!hasActiveOwner) {
      const nextOwner = remainingMembers
        .filter((m) => m.status === 'active')
        .sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt))[0];

      if (nextOwner) {
        nextOwner.role = 'owner';
        group.createdBy = nextOwner.user;
      } else {
        await Expense.deleteMany({ groupId: group._id });
        await GroupJoinRequest.deleteMany({ groupId: group._id });
        await Group.deleteOne({ _id: group._id });
        continue;
      }
    }

    group.members = remainingMembers;
    await group.save();
  }

  await GroupJoinRequest.deleteMany({ user: user._id });
  await User.deleteOne({ _id: user._id });

  res.status(200).json({
    success: true,
    message: 'Your account has been permanently deleted.',
  });
});
