import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

function getReminderStatus(entries) {
  const today = new Date().toISOString().split('T')[0];
  const has = entries.some(e => new Date(e.timestamp).toISOString().split('T')[0] === today);
  return { pending_reminder: !has, hasTodayCheckin: has };
}

describe('reminder logic', () => {
  it('shows pending when no check-in today', () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const result = getReminderStatus([{ timestamp: yesterday }]);
    assert.equal(result.pending_reminder, true);
    assert.equal(result.hasTodayCheckin, false);
  });

  it('clears pending when check-in exists today', () => {
    const today = new Date().toISOString();
    const result = getReminderStatus([{ timestamp: today }]);
    assert.equal(result.pending_reminder, false);
    assert.equal(result.hasTodayCheckin, true);
  });
});
