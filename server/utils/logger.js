import crypto from 'node:crypto';

function formatLog(level, message, meta = {}) {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  });
}

export function logInfo(message, meta = {}) {
  if (process.env.NODE_ENV === 'test') return;
  console.log(formatLog('info', message, meta));
}

export function logWarn(message, meta = {}) {
  if (process.env.NODE_ENV === 'test') return;
  console.warn(formatLog('warn', message, meta));
}

export function logError(message, meta = {}) {
  if (process.env.NODE_ENV === 'test') return;
  console.error(formatLog('error', message, meta));
}

export function requestLogger(req, res, next) {
  const incomingId = req.headers['x-request-id'];
  const requestId =
    typeof incomingId === 'string' && incomingId.trim().length > 0 && incomingId.length <= 64
      ? incomingId.trim()
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const cleanPath = (req.originalUrl || req.url || '/').split('?')[0];
    const meta = {
      requestId,
      method: req.method,
      path: cleanPath,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    };

    if (res.statusCode >= 500) {
      logError('HTTP request failed', meta);
    } else if (res.statusCode >= 400) {
      logWarn('HTTP client error', meta);
    } else {
      logInfo('HTTP request completed', meta);
    }
  });

  next();
}
