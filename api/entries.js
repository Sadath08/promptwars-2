import { readDb } from './_helpers.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    return res.status(200).json(readDb());
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
