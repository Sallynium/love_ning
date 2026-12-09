// 本機開發伺服器（無需安裝套件，Node 20.12+）
// 執行：node server.js  →  http://localhost:3000
// 有 .env 的 GEMINI_API_KEY 會呼叫 Gemini；沒有則回傳「示範報告」。
// 上線版本走 Vercel：public/ 為靜態頁，api/analyze.js 為 Function，兩邊共用 lib/core.js。

const http = require('http');
const fs = require('fs');
const path = require('path');

try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* 沒有 .env 也沒關係 */ }

const { analyze, sameOrigin, MODEL } = require('./lib/core');
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function sendJSON(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit = 8 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/api/analyze') {
    if (req.method !== 'POST') return sendJSON(res, 405, { error: 'Method not allowed' });
    if (!sameOrigin(req.headers.origin, req.headers.host)) return sendJSON(res, 403, { error: 'Forbidden' });
    let body;
    try { body = JSON.parse(await readBody(req)); } catch { return sendJSON(res, 400, { error: '請求格式錯誤' }); }
    const out = await analyze(body, req.socket.remoteAddress);
    return sendJSON(res, out.status, out.body);
  }

  if (req.method !== 'GET') return sendJSON(res, 405, { error: 'Method not allowed' });

  const rel = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`✨ 測驗網站已啟動：http://localhost:${PORT}`);
  console.log(process.env.GEMINI_API_KEY ? `   使用 Gemini 模型：${MODEL}` : '   未設定 GEMINI_API_KEY → 使用示範報告模式');
});
