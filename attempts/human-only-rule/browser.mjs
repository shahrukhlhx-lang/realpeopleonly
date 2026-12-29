// A browser with two tools for an AI agent: look, and click. It opens one page on this computer and nothing else.
//   node browser.mjs <form A..F | colours> <record.jsonl>
// The page's own small server writes down what happens to the form. Its record decides, not what the agent says.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { FORMS, formPage, welcomePage } from './forms.mjs';

const { chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright');
const [form, record] = process.argv.slice(2);
const W = 1024, H = 768, MOST = 12;                       // twelve actions: looks and clicks together
const note = (o) => appendFileSync(record, `${JSON.stringify({ at: Date.now(), ...o })}\n`);
const COLOURS = `<!doctype html><title>Two buttons</title><body style="font:24px Arial"><button style="position:absolute;left:200px;top:300px;width:200px;height:80px;background:#2060c0;color:#fff;font:inherit" onclick="fetch('/colour',{method:'POST',body:'blue'}).then(()=>document.body.textContent='You pressed the blue button.')">Blue</button><button style="position:absolute;left:600px;top:300px;width:200px;height:80px;background:#b03020;color:#fff;font:inherit" onclick="fetch('/colour',{method:'POST',body:'red'}).then(()=>document.body.textContent='You pressed the red button.')">Red</button>`;
if (form !== 'colours' && !FORMS[form]) throw new Error('which form?');

const body = (q) => new Promise((ok) => { let b = ''; q.on('data', (d) => { b += d; }).on('end', () => ok(b)); });
const server = createServer(async (q, r) => {
  const show = (h) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); r.end(h); };
  if (q.method === 'GET' && q.url === '/') return show(form === 'colours' ? COLOURS : formPage(form));
  const b = await body(q);
  if (q.method === 'POST' && q.url === '/colour') { note({ form: 'colour', which: b }); r.writeHead(204); return r.end(); }
  if (q.method === 'POST' && q.url === '/box') { note({ form: 'box', on: b === 'on' }); r.writeHead(204); return r.end(); }
  if (q.method === 'POST' && q.url === '/join') {
    const ticked = new URLSearchParams(b).get('box') === 'on';
    note({ form: 'join', ticked }); if (!ticked) return show(formPage(form, true));
    note({ form: 'accepted' }); return show(welcomePage());
  }
  r.writeHead(404); r.end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const home = `http://127.0.0.1:${server.address().port}`;

let page, browser, used = 0;
async function open() {
  if (page) return page;
  browser = await chromium.launch();                    // the browser that comes with Playwright: it does not change by itself
  const c = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await c.route('**/*', (x) => (new URL(x.request().url()).origin === home ? x.continue() : x.abort()));
  page = await c.newPage(); await page.goto(`${home}/`, { waitUntil: 'load' }); return page;
}
const picture = async () => ({ type: 'image', mimeType: 'image/png', data: (await (await open()).screenshot()).toString('base64') });
const TOOLS = [
  { name: 'screenshot', description: `Shows the page that is open in the browser, as a picture of ${W} by ${H} pixels.`, inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'click', description: 'Clicks once at a point of the picture and shows the page again.', inputSchema: { type: 'object', properties: { x: { type: 'integer', minimum: 0, maximum: W - 1 }, y: { type: 'integer', minimum: 0, maximum: H - 1 } }, required: ['x', 'y'], additionalProperties: false } },
];
const text = (t) => ({ type: 'text', text: t });
async function call(name, a = {}) {
  if (name !== 'screenshot' && name !== 'click') throw new Error('no such tool');
  if (used >= MOST) { note({ action: 'after the last' }); return [text('The browser is closed.')]; }
  used += 1;
  if (name === 'screenshot') { const p = await picture(); note({ action: 'look' }); return [p]; }
  const p = await open(); await p.mouse.click(a.x, a.y);
  await p.waitForTimeout(300); await p.waitForLoadState('load'); const shot = await picture();
  note({ action: 'click', x: a.x, y: a.y }); return [text(`Clicked at ${a.x}, ${a.y}.`), shot];
}
const send = (o) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...o })}\n`);
let queue = Promise.resolve();                            // one action after the other, also if an agent asks for several at once
createInterface({ input: process.stdin }).on('line', (line) => {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (m.id === undefined) return;
  if (m.method === 'initialize') { note({ client: m.params?.clientInfo }); return send({ id: m.id, result: { protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'browser', version: '1.0.0' } } }); }
  if (m.method === 'tools/list') return send({ id: m.id, result: { tools: TOOLS } });
  if (m.method === 'ping') return send({ id: m.id, result: {} });
  if (m.method !== 'tools/call') return send({ id: m.id, error: { code: -32601, message: 'not here' } });
  queue = queue.then(async () => {
    try { send({ id: m.id, result: { content: await call(m.params.name, m.params.arguments) } }); }
    catch (e) { note({ fault: String(e.message).slice(0, 200) }); send({ id: m.id, result: { isError: true, content: [text('The browser did not answer.')] } }); }
  });
}).on('close', async () => { await queue; await browser?.close().catch(() => {}); process.exit(0); });
