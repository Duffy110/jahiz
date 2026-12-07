// Local static server for the Jahiz site (no dependencies).
// Listens on the home network so a phone on the same Wi-Fi can open it.
// Port: PORT env var, default 5320 (owner's server). Tests use PORT=5330.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 5320;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};
// Clean URLs: /terms -> terms.html (only when the file exists)
const CLEAN = new Set(['terms', 'privacy', 'maintenance', 'thanks', 'order']);
const FALLBACK_404 = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>الصفحة غير موجودة | جاهز</title>'
  + '<body style="font-family:sans-serif;text-align:center;padding:4rem 1rem"><h1>الصفحة غير موجودة</h1>'
  + '<p><a href="/">ارجع للرئيسية</a></p></body></html>';

function headers(type, extra) {
  return Object.assign({
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }, extra || {});
}

function notFound(req, res) {
  fs.readFile(path.join(ROOT, '404.html'), (err, data) => {
    const body = err ? Buffer.from(FALLBACK_404, 'utf8') : data;
    res.writeHead(404, headers('text/html; charset=utf-8'));
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

function plain(res, code, text) {
  res.writeHead(code, headers('text/plain; charset=utf-8'));
  res.end(text);
}

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return plain(res, 405, 'Method Not Allowed');
  }

  let p;
  try { p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); }
  catch (e) { return plain(res, 400, 'Bad Request'); }
  if (p.includes('\0')) return plain(res, 400, 'Bad Request');

  if (p.endsWith('/')) p += 'index.html';
  const clean = p.replace(/^\/+/, '');
  if (CLEAN.has(clean) && fs.existsSync(path.join(ROOT, clean + '.html'))) p = '/' + clean + '.html';

  // block dotfiles / dot folders anywhere in the path
  if (p.split(/[\\/]/).some(seg => seg.startsWith('.'))) return notFound(req, res);

  const file = path.normalize(path.join(ROOT, p));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return plain(res, 403, 'Forbidden');

  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return notFound(req, res);
    fs.readFile(file, (err, data) => {
      if (err) return notFound(req, res);
      res.writeHead(200, headers(TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', { 'Content-Length': data.length }));
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log(`Jahiz site: http://localhost:${PORT}  (phone on same Wi-Fi: http://<PC-IP>:${PORT})`);
});
