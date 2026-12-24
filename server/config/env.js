export function parseAllowedOrigins(rawValue = '') {
  return String(rawValue)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function validateEnv() {
  const nodeEnv = (process.env.NODE_ENV || 'development').trim();
  const isProduction = nodeEnv === 'production';

  const rawPort = process.env.PORT || '5000';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port number between 1 and 65535.');
  }

  const mongoUri = (process.env.MONGODB_URI || process.env.MONGO_URI || '').trim();
  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI (or MONGO_URI) is not configured in environment variables.'
    );
  }

  const jwtSecret = process.env.JWT_SECRET?.trim() || '';
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  if (isProduction && jwtSecret.length < 32) {
    throw new Error(
      'JWT_SECRET must be at least 32 characters long in production.'
    );
  }

  const inviteHmacSecret = process.env.INVITE_HMAC_SECRET?.trim() || '';
  if (isProduction && !inviteHmacSecret) {
    throw new Error(
      'INVITE_HMAC_SECRET is not configured in environment variables.'
    );
  }
  if (inviteHmacSecret && inviteHmacSecret === jwtSecret) {
    throw new Error('INVITE_HMAC_SECRET must be separate from JWT_SECRET.');
  }
  if (isProduction && inviteHmacSecret.length < 32) {
    throw new Error(
      'INVITE_HMAC_SECRET must be at least 32 characters long in production.'
    );
  }

  const jwtExpiresIn = (process.env.JWT_EXPIRES_IN || '7d').trim();
  const allowedOrigins = parseAllowedOrigins(
    process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || ''
  );

  if (isProduction && allowedOrigins.length === 0) {
    throw new Error(
      'CLIENT_ORIGIN must be configured in production to enforce CORS.'
    );
  }

  const trustProxy =
    process.env.TRUST_PROXY === '1' ||
    process.env.TRUST_PROXY === 'true' ||
    isProduction;

  return {
    nodeEnv,
    isProduction,
    port,
    mongoUri,
    jwtSecret,
    inviteHmacSecret,
    jwtExpiresIn,
    allowedOrigins,
    trustProxy,
  };
}
