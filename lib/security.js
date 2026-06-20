export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data:;"
};

export const MAX_BODY_BYTES = 10240;

export class RateLimiter {
  constructor(maxRequests = 40, windowMs = 60000) {
    this.max = maxRequests;
    this.window = windowMs;
    this.hits = new Map();
  }

  isAllowed(key) {
    const now = Date.now();
    let entry = this.hits.get(key);
    if (!entry || now - entry.start > this.window) {
      entry = { count: 0, start: now };
    }
    entry.count += 1;
    this.hits.set(key, entry);
    return entry.count <= this.max;
  }

  reset() {
    this.hits.clear();
  }
}

export function getClientKey(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}
