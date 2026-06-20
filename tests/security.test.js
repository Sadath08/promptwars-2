import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RateLimiter, SECURITY_HEADERS } from '../lib/security.js';

describe('RateLimiter', () => {
  it('allows requests within limit', () => {
    const limiter = new RateLimiter(3, 60000);
    assert.equal(limiter.isAllowed('client-a'), true);
    assert.equal(limiter.isAllowed('client-a'), true);
    assert.equal(limiter.isAllowed('client-a'), true);
  });

  it('blocks requests over limit', () => {
    const limiter = new RateLimiter(2, 60000);
    assert.equal(limiter.isAllowed('client-b'), true);
    assert.equal(limiter.isAllowed('client-b'), true);
    assert.equal(limiter.isAllowed('client-b'), false);
  });

  it('tracks clients independently', () => {
    const limiter = new RateLimiter(1, 60000);
    assert.equal(limiter.isAllowed('x'), true);
    assert.equal(limiter.isAllowed('y'), true);
    assert.equal(limiter.isAllowed('x'), false);
  });
});

describe('SECURITY_HEADERS', () => {
  it('includes essential security headers', () => {
    assert.ok(SECURITY_HEADERS['X-Content-Type-Options']);
    assert.ok(SECURITY_HEADERS['X-Frame-Options']);
    assert.ok(SECURITY_HEADERS['Content-Security-Policy']);
  });
});
