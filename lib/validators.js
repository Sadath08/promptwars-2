const ALLOWED_SUBJECTS = ['Physics', 'Chemistry', 'Math', 'Mock Test', 'Revision', 'Other'];

export function sanitizeText(str, maxLen = 2000) {
  if (typeof str !== 'string') return '';
  return str.replace(/<[^>]*>/g, '').replace(/[<>"'`]/g, '').trim().slice(0, maxLen);
}

export function clampNum(value, min, max, fallback) {
  const n = Number(value);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function validateCheckin(body = {}) {
  const journal = sanitizeText(body.journal, 2000);
  if (!journal) {
    throw Object.assign(new Error('Journal entry is required'), { status: 400 });
  }

  const subject = sanitizeText(body.subject, 50);
  const validSubject = ALLOWED_SUBJECTS.includes(subject) ? subject : 'Other';

  return {
    mood: clampNum(body.mood, 1, 10, 5),
    sleep: clampNum(body.sleep, 0, 24, 7),
    subject: validSubject,
    daysUntilExam: clampNum(body.daysUntilExam, 0, 365, 0),
    journal
  };
}

export function validateChat(body = {}) {
  const message = sanitizeText(body.message, 1000);
  if (!message) {
    throw Object.assign(new Error('Message is required'), { status: 400 });
  }

  const history = Array.isArray(body.history) ? body.history.slice(-20) : [];
  const sanitizedHistory = history
    .filter(m => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'assistant'))
    .map(m => ({ role: m.role, text: sanitizeText(m.text, 1000) }));

  return { message, history: sanitizedHistory };
}

export function hasEnoughEntries(count, min = 5) {
  return count >= min;
}
