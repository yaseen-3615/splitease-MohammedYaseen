import jwt from 'jsonwebtoken';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return secret;
}

export function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN?.trim() || '7d';
}

export function signAuthToken(userId, tokenVersion = 0) {
  const secret = getJwtSecret();
  const expiresIn = getJwtExpiresIn();
  const id = String(userId);
  const tv = Number.isInteger(tokenVersion) && tokenVersion >= 0 ? tokenVersion : 0;

  return jwt.sign({ sub: id, userId: id, tv }, secret, { expiresIn });
}

export function verifyAuthToken(token) {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
}
