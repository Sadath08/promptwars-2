import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeText,
  clampNum,
  validateCheckin,
  validateChat,
  hasEnoughEntries
} from '../lib/validators.js';

describe('sanitizeText', () => {
  it('strips HTML tags', () => {
    assert.equal(sanitizeText('<script>alert(1)</script>hello'), 'alert(1)hello');
  });

  it('limits length', () => {
    assert.equal(sanitizeText('a'.repeat(50), 10).length, 10);
  });

  it('returns empty string for non-string input', () => {
    assert.equal(sanitizeText(null), '');
  });
});

describe('clampNum', () => {
  it('clamps within range', () => {
    assert.equal(clampNum(15, 1, 10, 5), 10);
    assert.equal(clampNum(-1, 1, 10, 5), 1);
  });

  it('uses fallback for invalid numbers', () => {
    assert.equal(clampNum('bad', 1, 10, 5), 5);
  });
});

describe('validateCheckin', () => {
  it('accepts valid check-in data', () => {
    const result = validateCheckin({
      mood: 7,
      sleep: 6,
      subject: 'Physics',
      daysUntilExam: 10,
      journal: 'Studied well today'
    });
    assert.equal(result.mood, 7);
    assert.equal(result.subject, 'Physics');
    assert.equal(result.journal, 'Studied well today');
  });

  it('rejects empty journal', () => {
    assert.throws(() => validateCheckin({ journal: '' }), /Journal entry is required/);
  });

  it('defaults unknown subject to Other', () => {
    const result = validateCheckin({ journal: 'test', subject: 'Unknown' });
    assert.equal(result.subject, 'Other');
  });
});

describe('validateChat', () => {
  it('accepts valid chat message', () => {
    const result = validateChat({ message: 'I feel stressed', history: [] });
    assert.equal(result.message, 'I feel stressed');
  });

  it('rejects empty message', () => {
    assert.throws(() => validateChat({ message: '   ' }), /Message is required/);
  });

  it('limits history to last 20 messages', () => {
    const history = Array.from({ length: 25 }, (_, i) => ({ role: 'user', text: `msg ${i}` }));
    const result = validateChat({ message: 'hi', history });
    assert.equal(result.history.length, 20);
    assert.equal(result.history[0].text, 'msg 5');
  });
});

describe('hasEnoughEntries', () => {
  it('returns true when count meets minimum', () => {
    assert.equal(hasEnoughEntries(5), true);
    assert.equal(hasEnoughEntries(4), false);
  });
});
