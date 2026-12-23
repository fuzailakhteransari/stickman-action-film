// Drives the Chrome (or Edge, Chromium) that is already installed. No npm packages: Node 22+ has WebSocket built in,
// and Chrome speaks its DevTools protocol over it.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';

export function findChrome() {
  const e = process.env, own = e.CHROME || e.CHROME_PATH; if (own) { if (!fs.existsSync(own)) throw new Error('CHROME points to a missing file: ' + own); return own; }
  const pf = [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean), list = process.platform === 'win32'
    ? ['Google/Chrome/Application/chrome.exe', 'Chromium/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe'].flatMap(f => pf.map(d => path.join(d, f)))
    : process.platform === 'darwin' ? ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].flatMap(n => ['/Applications', path.join(os.homedir(), 'Applications')].map(d => `${d}/${n}.app/Contents/MacOS/${n}`))
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'].map(n => spawnSync('sh', ['-c', 'command -v ' + n]).stdout?.toString().trim()).concat('/snap/bin/chromium');
  const hit = list.find(f => f && fs.existsSync(f)); if (!hit) throw new Error('No Chrome, Edge or Chromium found. Install one, or set the environment variable CHROME to its full path.'); return hit;
}
const GPU = { win32: ['--use-angle=d3d11'], darwin: ['--use-angle=metal'], linux: ['--enable-unsafe-swiftshader'] }[process.platform] || [];

/** One browser with its own throw-away profile. show: visible window. */
export async function launch({ show = false, args = [] } = {}) {
  if (typeof WebSocket === 'undefined') throw new Error('Node 22 or newer is needed (this is ' + process.version + ').');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-chrome-')), port = path.join(dir, 'DevToolsActivePort');
  const child = spawn(findChrome(), [`--user-data-dir=${dir}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--disable-search-engine-choice-screen',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--force-color-profile=srgb', '--password-store=basic', '--use-mock-keychain', '--enable-gpu', '--ignore-gpu-blocklist', ...GPU,
    ...(show ? [] : ['--headless=new', '--hide-scrollbars', '--mute-audio']), ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : []), ...args, ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  let dead = false; child.on('exit', () => { dead = true; }); const clean = () => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch { /* the system removes it later */ } };
  for (let i = 0; ; i++) { if (fs.existsSync(port) && fs.readFileSync(port, 'utf8').includes('\n')) break; if (dead || i > 300) { child.kill(); clean(); throw new Error('Chrome did not start: ' + findChrome()); } await new Promise(r => setTimeout(r, 50)); }
  const [p, id] = fs.readFileSync(port, 'utf8').split('\n'), ws = new WebSocket(`ws://127.0.0.1:${p}${id.trim()}`); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no connection to Chrome')); });
  let n = 0; const wait = new Map(), heard = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); if (w) d.error ? w.no(new Error(`${w.method}: ${d.error.message}`)) : w.ok(d.result); } else heard.get(d.sessionId || '')?.(d.method, d.params); };
  ws.onclose = () => { for (const w of wait.values()) w.no(new Error('Chrome closed')); wait.clear(); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { if (ws.readyState !== 1) return no(new Error('Chrome closed')); wait.set(++n, { ok, no, method }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const close = async () => { try { await Promise.race([send('Browser.close'), new Promise(r => setTimeout(r, 2000))]); } catch { /* already gone */ } for (let i = 0; i < 40 && !dead; i++) await new Promise(r => setTimeout(r, 50)); if (!dead) child.kill(); await new Promise(r => setTimeout(r, 100)); clean(); };
  const newPage = async size => { const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), pg = new Page((m, a) => send(m, a, sessionId)); heard.set(sessionId, (m, a) => pg.event(m, a)); await pg.init(size); return pg; };
  return { newPage, close, send };
}

const KEYS = { ' ': ['Space', 32, ' '], Escape: ['Escape', 27], Enter: ['Enter', 13, '\r'], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], '.': ['Period', 190, '.'], ',': ['Comma', 188, ','] };
class Page {
  constructor(send) { this.send = send; this.name = s => s; /* open.mjs: names the source line behind a line of the page */ this.errors = []; this.requests = []; this.log = null; }
  async init({ width = 1280, height = 720, mobile = false, scale = 1 } = {}) { for (const d of ['Page', 'Runtime', 'Log']) await this.send(d + '.enable'); await this.send('Network.enable', { maxPostDataSize: 1 }); // without the limit every uploaded picture is echoed here and breaks the connection
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }); if (mobile) await this.send('Emulation.setTouchEmulationEnabled', { enabled: true }); this.size = { width, height }; }
  event(m, a) {
    if (m === 'Runtime.exceptionThrown') { const e = a.exceptionDetails; this.errors.push(this.name(e.exception?.description?.split('\n').slice(0, 4).join(' | ') || e.text)); }
    else if (m === 'Runtime.consoleAPICalled') { const t = a.args.map(x => x.value ?? x.description ?? '').join(' '); if (this.log) this.log(a.type, t); if (a.type === 'error' || a.type === 'warning') this.errors.push(a.type + ': ' + t.slice(0, 300)); }
    else if (m === 'Log.entryAdded' && a.entry.level === 'error') this.errors.push(a.entry.text + ' ' + (a.entry.url || ''));
    else if (m === 'Network.requestWillBeSent') this.requests.push(a.request.url);
    else if (m === 'Fetch.requestPaused') this.send('Fetch.failRequest', { requestId: a.requestId, errorReason: 'Failed' }).catch(() => {});
    else if (m === 'Page.loadEventFired') this.loaded?.();
  }
  /** runs before any script of the page */
  before(code) { return this.send('Page.addScriptToEvaluateOnNewDocument', { source: code }); }
  async goto(url) { const done = new Promise(r => { this.loaded = r; }), r = await this.send('Page.navigate', { url }); if (r.errorText) throw new Error(r.errorText + ' ' + url); await Promise.race([done, new Promise(r => setTimeout(r, 30000))]); }
  /** runs a function (or an expression) in the page and returns its result */
  async eval(fn, ...a) { const r = await this.send('Runtime.evaluate', { expression: typeof fn === 'function' ? `(${fn})(...${JSON.stringify(a)})` : fn, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error('page: ' + this.name((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split('\n').slice(0, 5).join(' | '))); return r.result.value; }
  async until(fn, { timeout = 60000, every = 50, args = [], strict = false } = {}) { const t = Date.now(); for (;;) { const v = await this.eval(fn, ...args); if (v) return v; if (Date.now() - t > (strict && this.errors.length ? 2500 : timeout)) throw new Error('waited ' + ((Date.now() - t) / 1000).toFixed(0) + ' s for ' + String(fn).slice(0, 120) + (this.errors.length ? '\npage errors: ' + this.errors.slice(0, 4).join('\n') : '')); await new Promise(r => setTimeout(r, every)); } }
  mouse(type, x, y, o = {}) { this.at = [x, y]; return this.send('Input.dispatchMouseEvent', { type, x, y, button: 'none', ...o }); }
  move(x, y) { return this.mouse('mouseMoved', x, y); }
  async down(x, y) { await this.mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 }); }
  async up(x, y) { await this.mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 }); }
  box(sel) { return this.eval(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, sel); }
  async click(sel) { const b = await this.box(sel), x = b.x + b.width / 2, y = b.y + b.height / 2; await this.move(x, y); await this.down(x, y); await this.up(x, y); }
  async tap(sel) { const b = typeof sel === 'string' ? await this.box(sel) : { x: sel[0], y: sel[1], width: 0, height: 0 }, p = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p }); await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  async key(k) { const [code, vk, text] = KEYS[k] || ['Key' + k.toUpperCase(), k.toUpperCase().charCodeAt(0), k], o = { key: k, code, windowsVirtualKeyCode: vk }; await this.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...o, ...(text ? { text } : {}) }); await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...o }); }
  async shot(file) { const { data } = await this.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(data, 'base64')); }
  /** requests whose address contains one of these texts fail, as if the file were missing */
  block(...parts) { return this.send('Fetch.enable', { patterns: parts.map(p => ({ urlPattern: '*' + p + '*' })) }); }
  slow(bytesPerSecond, latency = 40) { return this.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: bytesPerSecond, uploadThroughput: bytesPerSecond }); }
  wait(ms) { return new Promise(r => setTimeout(r, ms)); }
}
