/**
 * Build the full-course PDF from course-pdf.html using headless Edge/Chrome.
 *
 * Usage:
 *   npm run build     # regenerates course-pdf.html
 *   npm run pdf       # prints it to assets/files/power-unit-tong-course.pdf
 *   npm run build     # refresh PDF links/size on the site
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'course-pdf.html');
const OUT_DIR = path.join(ROOT, 'assets', 'files');
const OUT = path.join(OUT_DIR, 'power-unit-tong-course.pdf');
const PORT = Number(process.env.PDF_CDP_PORT || 9335);
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'jtc-pdf-'));

const candidates = [
  process.env.EDGE_PATH,
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
].filter(Boolean);

const browser = candidates.find((p) => {
  try { return fs.existsSync(p); } catch (e) { return false; }
});
if (!browser) {
  console.error('Could not find Edge or Chrome. Set EDGE_PATH or CHROME_PATH.');
  process.exit(1);
}
if (!fs.existsSync(SOURCE)) {
  console.error('course-pdf.html is missing. Run: npm run build');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch (e) {}
    await sleep(250);
  }
  throw new Error('DevTools endpoint did not start on port ' + PORT);
}

let child;
try {
  child = spawn(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    'about:blank'
  ], { stdio: 'ignore' });

  await waitForDevtools();

  const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const mid = ++id;
      pending.set(mid, resolve);
      ws.send(JSON.stringify({ id: mid, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');

  const url = pathToFileURL(SOURCE).href;
  const nav = await send('Page.navigate', { url });
  if (nav.error) throw new Error('Navigation failed: ' + JSON.stringify(nav.error));

  // Give layout and webfonts a moment; fall back to system fonts if offline.
  await sleep(1200);
  await send('Runtime.evaluate', {
    expression:
      'Promise.race([document.fonts.ready.then(function(){return "fonts";}), new Promise(function(r){setTimeout(function(){r("timeout");}, 5000);})])',
    awaitPromise: true,
    returnByValue: true
  });
  await sleep(400);

  const info = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({title:document.title,ready:document.readyState,modules:document.querySelectorAll(".pdf-module").length,quizzes:document.querySelectorAll(".pdf-quiz-block").length,height:document.documentElement.scrollHeight})',
    returnByValue: true
  });
  console.log('source:', info.result && info.result.result && info.result.result.value);

  const res = await send('Page.printToPDF', {
    landscape: false,
    displayHeaderFooter: true,
    printBackground: true,
    headerTemplate: '<div></div>',
    footerTemplate:
      '<div style="width:100%;font-size:8px;color:#6b7f8a;text-align:center;font-family:Arial,sans-serif;">Power Unit &amp; Tong &middot; <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    paperWidth: 8.2677,
    paperHeight: 11.6929,
    marginTop: 0.55,
    marginBottom: 0.7,
    marginLeft: 0.5,
    marginRight: 0.5,
    scale: 1
  });

  if (res.error || !res.result || !res.result.data) {
    throw new Error('printToPDF failed: ' + JSON.stringify(res.error || res));
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(res.result.data, 'base64'));

  const pdf = fs.readFileSync(OUT);
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const size = pdf.length;
  console.log(`pdf: ${path.relative(ROOT, OUT)}`);
  console.log(`size: ${(size / 1024).toFixed(0)} KB`);
  console.log(`pages: ${pages || 'unknown'}`);

  ws.close();
} finally {
  if (child && !child.killed) {
    try { child.kill(); } catch (e) {}
  }
  await sleep(500);
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
}
