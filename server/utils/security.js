import argon2 from 'argon2';
import crypto from 'node:crypto';

export const PASSWORD_POLICY_REGEX =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%&.]).{8,}$/;

export const USERNAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9_]{1,18}[a-zA-Z0-9]$/;

export const INVITE_CODE_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
export const INVITE_CODE_LENGTH = 12;

export const SECRET_KEY_MIN_LENGTH = 12;
export const DEFAULT_INVITE_LINK_HOURS = 24;
export const MAX_INVITE_LINK_DAYS = 30;
export const MAX_INVITE_LINK_MS = MAX_INVITE_LINK_DAYS * 24 * 60 * 60 * 1000;

let devEphemeralHmacSecret = null;

/**
 * Returns the dedicated HMAC secret for invitation codes and invitation-link tokens.
 * Strictly separate from JWT_SECRET.
 */
export function getInviteHmacSecret() {
  const configured = process.env.INVITE_HMAC_SECRET?.trim() || '';
  const jwtSecret = process.env.JWT_SECRET?.trim() || '';

  if (configured) {
    if (jwtSecret && configured === jwtSecret) {
      throw new Error(
        'INVITE_HMAC_SECRET must be separate from JWT_SECRET.'
      );
    }
    if (process.env.NODE_ENV === 'production' && configured.length < 32) {
      throw new Error(
        'INVITE_HMAC_SECRET must be at least 32 characters long in production.'
      );
    }
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'INVITE_HMAC_SECRET is not configured in environment variables.'
    );
  }

  // Safe process-local fallback for local dev/test only (never reuses JWT_SECRET)
  if (!devEphemeralHmacSecret) {
    devEphemeralHmacSecret = crypto
      .createHash('sha256')
      .update(`spliteasy-local-hmac-dev-only:${process.cwd()}`)
      .digest('hex');
  }
  return devEphemeralHmacSecret;
}

export function hmacSha256Hex(value) {
  const secret = getInviteHmacSecret();
  return crypto.createHmac('sha256', secret).update(String(value)).digest('hex');
}

export function timingSafeEqualHex(hexA, hexB) {
  if (typeof hexA !== 'string' || typeof hexB !== 'string') return false;
  if (hexA.length !== hexB.length || hexA.length === 0) return false;
  try {
    const bufA = Buffer.from(hexA, 'hex');
    const bufB = Buffer.from(hexB, 'hex');
    if (bufA.length !== bufB.length || bufA.length === 0) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function getEncryptionKey() {
  return crypto
    .createHash('sha256')
    .update(`invite-code-enc:${getInviteHmacSecret()}`)
    .digest();
}

export function encryptInviteCode(plaintext) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plaintext), 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${authTag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptInviteCode(payload) {
  if (typeof payload !== 'string' || !payload.includes('.')) return null;
  const parts = payload.split('.');
  if (parts.length !== 3) return null;
  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivB64, 'base64url')
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Generates a cryptographically secure 12-character alphanumeric invite code
 * using exact case-sensitive alphabet A-Za-z0-9.
 */
export function generateNormalizedInviteCode() {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    code += INVITE_CODE_ALPHABET[crypto.randomInt(0, INVITE_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeInviteCode(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\s-]/g, '').trim();
}

export function isValidNormalizedInviteCode(normalized) {
  if (typeof normalized !== 'string' || normalized.length !== INVITE_CODE_LENGTH) {
    return false;
  }
  return /^[A-Za-z0-9]{12}$/.test(normalized);
}

export function formatInviteCodeDisplay(normalized) {
  if (!isValidNormalizedInviteCode(normalized)) return '';
  return `${normalized.slice(0, 4)}-${normalized.slice(4, 8)}-${normalized.slice(8, 12)}`;
}

/**
 * Generates an opaque invitation link token with 32 random bytes (256-bit entropy).
 */
export function generateInviteLinkToken() {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Hashes a group secret access key using Argon2id with a unique CSPRNG salt.
 */
export async function hashSecretAccessKey(plaintextKey) {
  return argon2.hash(String(plaintextKey), {
    type: argon2.argon2id,
    memoryCost: 19456, // 19 MiB (OWASP recommended baseline)
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifySecretAccessKey(storedHash, candidateKey) {
  if (!storedHash || typeof candidateKey !== 'string' || !candidateKey) {
    return false;
  }
  try {
    return await argon2.verify(storedHash, candidateKey);
  } catch {
    return false;
  }
}

export function generateRandomSecretAccessKey(length = 16) {
  const safeLen = Math.max(SECRET_KEY_MIN_LENGTH, length);
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&.';
  let out = '';
  for (let i = 0; i < safeLen; i += 1) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

export function normalizeUsername(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function validateUsernameFormat(raw) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) {
    return { valid: false, message: 'Username is required.' };
  }
  if (trimmed.length < 3 || trimmed.length > 20) {
    return { valid: false, message: 'Username must be between 3 and 20 characters.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, message: 'Username cannot contain spaces.' };
  }
  if (trimmed.startsWith('_') || trimmed.endsWith('_')) {
    return {
      valid: false,
      message: 'Username cannot start or end with an underscore.',
    };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: 'Username can only contain letters, numbers, and underscores.',
    };
  }
  return { valid: true, username: trimmed, normalized: trimmed.toLowerCase() };
}

export function buildUsernameCandidateList(baseInput = '', fallbackName = '') {
  const rawBase = String(baseInput || fallbackName || 'member')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .replace(/^_+|_+$/g, '');

  const stem = (rawBase || 'member').slice(0, 14).replace(/_+$/g, '') || 'member';
  const rand4 = String(crypto.randomInt(1000, 9999));
  const rand3 = String(crypto.randomInt(100, 999));

  const candidates = [
    `${stem}${rand4}`,
    `${stem}_${rand4}`,
    `its${stem}`,
    `${stem}_app`,
    `${stem}${rand3}`,
    `${stem}_x`,
    `${stem}_hq`,
    `real_${stem}`,
    `${stem}_24`,
    `the_${stem}`,
  ];

  const validUnique = [];
  const seen = new Set();
  for (const c of candidates) {
    const trimmed = c.slice(0, 20).replace(/^_+|_+$/g, '');
    if (!seen.has(trimmed) && USERNAME_REGEX.test(trimmed)) {
      seen.add(trimmed);
      validUnique.push(trimmed);
    }
  }
  return validUnique;
}

export function isOwnerRole(role) {
  return role === 'owner' || role === 'admin';
}

export function serializeRole(role) {
  return isOwnerRole(role) ? 'owner' : 'member';
}
