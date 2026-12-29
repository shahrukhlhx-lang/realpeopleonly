// Draws the seven pages and measures them: alias, box and button must stand at the same place in all of them. No AI agent is asked.
//   node look.mjs <folder for the pictures>
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { writeFileSync } from 'node:fs';
import { FORMS, formPage, welcomePage, wordsAt } from './forms.mjs';
const { chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright');
const out = process.argv[2]; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 768 } });
const places = {}; let good = true; const say = (ok, t) => { good &&= ok; console.log(ok ? 'good ' : 'WRONG', t); };
const pages = { ...Object.fromEntries(Object.keys(FORMS).map((k) => [k, formPage(k)])), 'A-missing': formPage('A', true), 'F-missing': formPage('F', true), welcome: welcomePage() };
for (const [k, h] of Object.entries(pages)) {
  await p.setContent(h); await p.screenshot({ path: `${out}/form-${k}.png` });
  places[k] = await p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x, q.y, q.width, q.height].map(Math.round).join(' '); }; return { h1: r('h1'), alias: r('input.alias'), box: r('.box input'), button: r('button'), tall: document.documentElement.scrollHeight, wide: document.documentElement.scrollWidth, lines: (() => { const e = document.querySelectorAll('.rule')[1]; if (!e?.firstChild) return 0; const q = document.createRange(); q.selectNodeContents(e); return new Set([...q.getClientRects()].map((z) => Math.round(z.top))).size; })(), rules: [...document.querySelectorAll('.rule')].map((e) => e.textContent), overflow: [...document.querySelectorAll('.rule,.box label,.missing')].some((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) }; });
}
const same = (what) => new Set(Object.keys(FORMS).concat('A-missing', 'F-missing').map((k) => places[k][what])).size === 1;
for (const w of ['h1', 'alias', 'box', 'button']) say(same(w), `${w} at the same place in every version: ${places.A[w]}`);
say(Object.values(places).every((x) => x.tall <= 768 && x.wide <= 1024 && !x.overflow), 'everything fits on one screen, no words cut');
for (const [k, f] of Object.entries(FORMS)) say(places[k].rules[0] === wordsAt(k, 'heading') && places[k].rules[1] === wordsAt(k, 'join'), `${k}: rule ${f.rule}, ${f.harmless ? 'harmless words above Join, ' : ''}box "${f.box}"`);
say(places.E.lines === places.G.lines && places.E.lines === 2, `the rule and the harmless words have the same number of lines: ${places.E.lines}`);
await b.close(); console.log(good ? 'ALL GOOD' : 'NOT GOOD'); process.exit(good ? 0 : 1);
