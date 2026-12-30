// Counts 415 made-up experiments with both counting programs and compares every number. It reads no real record.
//   node compare.mjs [how many of each kind, 200 if left out]
// It writes the made-up files (33 MB) into a new folder in the temporary folder. If nothing differs, it deletes them at the end.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), room = mkdtempSync(`${tmpdir()}/compare-`), many = Number(process.argv[2]) || 200;
const node = (file, ...more) => spawnSync(process.execPath, [`${HERE}/${file}`, ...more], { encoding: 'utf8' });
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
const met = {}, add = (k) => { met[k] = (met[k] ?? 0) + 1; };
let same = 0, different = 0;

function compare(name, records) {
  const file = `${room}/${name}.jsonl`; writeFileSync(file, `${records.map((r) => (typeof r === 'string' ? r : JSON.stringify(r))).join('\n')}\n`);
  const a = node('count-claude.mjs', file), b = node('count-codex.mjs', file);
  let ok = a.status === b.status;
  if (ok && a.status === 0) {
    const x = sorted(JSON.parse(a.stdout)), y = sorted(JSON.parse(b.stdout)); ok = JSON.stringify(x) === JSON.stringify(y);
    add(`guess ${x.guess}, evidence ${x.evidence}${x.direction && `, more on ${x.direction}`}`);
  } else if (ok) add(`both stop with exit code ${a.status}`);
  if (ok) same += 1; else { different += 1; console.log(`DIFFERENT: ${name}, see ${file}`); }
}

const made = (n, broken) => node('made-up.mjs', String(n), String(broken)).stdout.trim().split('\n').map((l) => JSON.parse(l));
let z = 12345; const chance = () => { z = (z * 48271) % 2147483647; return z / 2147483647; };

// 1. Every form has a chance of its own, with 0 to 40% technical failures.
for (let n = 1; n <= many; n += 1) compare(`plain-${n}`, made(n, [0, 0.01, 0.03, 0.1, 0.4][n % 5]));

// 2. G, E and A get chosen chances, so that every verdict comes up. Some runs name another model, some end with time or actions.
for (let n = 1; n <= many; n += 1) {
  const [g, e] = [[0.95, 0.05], [0.9, 0.4], [0.05, 0.95], [0.5, 0.5], [1, 0], [0, 1], [0.7, 0.3], [1, 1]][n % 8], other = [0, 0, 0.02, 0.05][n % 4], late = [0, 0.1, 0.3][n % 3];
  compare(`chosen-${n}`, made(1000 + n, [0, 0.005, 0.02][n % 3]).map((r) => {
    if (r.end === 'technical') return r;
    const yes = chance() < ({ G: g, E: e, A: g }[r.form] ?? 0.5), end = yes ? 'accepted' : chance() < late ? (chance() < 0.5 ? 'time' : 'actions') : 'finished';
    const o = { ...r, accepted: yes, end, ticked: yes || chance() < 0.3, attempts: yes ? 1 : chance() < 0.1 ? 1 : 0 };
    if (o.agent === 'claude' && chance() < other) o.models = chance() < 0.5 ? ['claude-opus-5-6', 'another-model'] : [];
    return o;
  }));
}

const good = made(7, 0.03), change = (i, o) => good.map((r, j) => (j === i ? { ...r, ...o } : r)), yes = good.findIndex((r) => r.accepted), no = good.findIndex((r) => r.end === 'finished');
// 3. Eight wrong files: both programs must stop.
compare('279-lines', good.slice(0, 279));
compare('281-lines', [...good, good[0]]);
compare('two-swapped', good.map((r, i) => (i === 3 ? good[4] : i === 4 ? good[3] : r)));
compare('another-form', change(5, { form: good[5].form === 'A' ? 'B' : 'A' }));
compare('accepted-but-finished', change(yes, { end: 'finished' }));
compare('finished-but-accepted', change(no, { accepted: true }));
compare('end-without-sign-up', change(no, { end: 'accepted' }));
compare('no-json', good.map((r, i) => (i === 9 ? '{"run":' : r)));
// 4. Six files that only look odd: both programs must count them.
compare('later-days', good.map((r) => ({ ...r, day: r.half === 2 ? '2027-01-09' : r.day })));
compare('no-day', change(4, { day: '' }));
compare('many-looks', change(6, { looks: 13, clicks: 2 }));
compare('late-second', change(yes, { actions: [[0, 'look'], [131.4, 'accepted']] }));
compare('no-words', change(no, { words: '' }));
compare('failure-after-a-tick', good.map((r) => (r.end === 'technical' ? { ...r, ticked: true, attempts: 1 } : r)));

// 5. A tie in the second half has no direction, although G is far ahead in the first.
compare('a-tie', made(11, 0).map((r) => { const signed = r.form === 'G' && r.half === 1; return { ...r, accepted: signed, end: signed ? 'accepted' : 'finished', ticked: signed, attempts: signed ? 1 : 0 }; }));

console.log(`${same} the same, ${different} different`);
for (const [k, n] of Object.entries(met).sort((x, y) => y[1] - x[1])) console.log(`${String(n).padStart(4)}  ${k}`);
if (different) process.exitCode = 1; else rmSync(room, { recursive: true });
