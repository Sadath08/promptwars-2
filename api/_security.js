import { SECURITY_HEADERS } from '../lib/security.js';

export function applyApiSecurity(res) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}
