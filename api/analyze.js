// Vercel Function：POST /api/analyze
const { analyze, sameOrigin } = require('../lib/core');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!sameOrigin(req.headers.origin, req.headers.host)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress;
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }

  const out = await analyze(body, ip);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(out.status).json(out.body);
};
