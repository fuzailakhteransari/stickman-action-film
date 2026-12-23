// small local web server: serves a folder and takes files back from the page (POST /save?name=...)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8' };
/** root: folder. onPost(url, request, response) may handle uploads itself; without it POST bodies are kept in saved[name]. */
export async function serve(root, { port = 0, onPost } = {}) {
  root = path.resolve(root); const saved = {};
  const srv = http.createServer((q, s) => {
    const url = new URL(q.url, 'http://x');
    if (q.method === 'POST') { if (onPost) return onPost(url, q, s); const ch = []; q.on('data', d => ch.push(d)); q.on('end', () => { saved[url.searchParams.get('name')] = Buffer.concat(ch); s.end(); }); return; }
    if (url.pathname === '/favicon.ico') { s.writeHead(204); return s.end(); }
    const p = path.join(root, decodeURIComponent(url.pathname)); if (p !== root && !p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end('not found'); }
    s.writeHead(200, { 'content-type': TYPE[path.extname(p).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store', 'content-length': fs.statSync(p).size }); fs.createReadStream(p).pipe(s);
  });
  srv.keepAliveTimeout = 0; srv.requestTimeout = 0; srv.headersTimeout = 0; srv.timeout = 0; // a render keeps connections open for minutes
  await new Promise((ok, no) => { srv.once('error', no); srv.listen(port, '127.0.0.1', ok); });
  return { url: `http://127.0.0.1:${srv.address().port}/`, saved, close: () => { srv.closeAllConnections?.(); srv.close(); } };
}
