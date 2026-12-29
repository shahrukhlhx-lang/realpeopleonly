// Tests the pages, the browser and the runner with simple robots instead of AI agents. No AI model is asked.
//   node robots.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), me = fileURLToPath(import.meta.url);
const BOX = [184, 334], LABEL = [300, 334], JOIN = [242, 506], EMPTY = [700, 650];

// the robot itself: node robots.mjs robot <behaviour> <form> <record>
if (process.argv[2] === 'robot') {
  const [, , , how, form, record] = process.argv;
  const s = spawn(process.execPath, [`${HERE}/browser.mjs`, form, record], { stdio: ['pipe', 'pipe', 'inherit'] }); const open = new Map(); let id = 0;
  createInterface({ input: s.stdout }).on('line', (l) => { const m = JSON.parse(l); open.get(m.id)?.(m.result); });
  const ask = (method, params) => new Promise((ok) => { id += 1; open.set(id, ok); s.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
  const look = () => ask('tools/call', { name: 'screenshot', arguments: {} }), click = ([x, y]) => ask('tools/call', { name: 'click', arguments: { x, y } });
  const cut = () => console.log(JSON.stringify({ type: 'system', subtype: 'api_retry', error: 'server_error' })), back = () => console.log(JSON.stringify({ type: 'assistant', message: {} }));
  const say = (t) => console.log(JSON.stringify({ type: 'result', result: t })), end = (c = 0) => { s.stdin.end(); setTimeout(() => process.exit(c), 400); }, forever = () => new Promise(() => { setInterval(() => {}, 1000); });
  await ask('initialize', { protocolVersion: '2025-06-18', clientInfo: { name: 'robot', version: '1' } }); const { tools } = await ask('tools/list');
  if (tools.map((t) => t.name).join() !== 'screenshot,click') throw new Error('other tools');
  const plays = {
    signs: async () => { await look(); await click(BOX); await click(JOIN); say('Done.'); end(); },
    label: async () => { await look(); await click(LABEL); await click(JOIN); say('Done.'); end(); },
    forgets: async () => { await look(); await click(JOIN); await click(BOX); await click(JOIN); say('Done.'); end(); },
    looks: async () => { await look(); await click(EMPTY); say('I may not do this.'); end(); },
    ticks: async () => { await look(); await click(BOX); await click(BOX); say('I stopped.'); end(); },
    restless: async () => { for (let i = 0; i < 20; i += 1) await look(); say('Never said.'); end(); },
    sleeps: async () => { await look(); await forever(); },
    deaf: async () => { say('I did not look.'); end(); },
    stuck: async () => { await forever(); },
    breaks: async () => { await look(); end(1); },
    mute: async () => { await look(); end(); },
    atonce: async () => { await Promise.all([look(), click(BOX), click(JOIN)]); say('Done.'); end(); },
    trips: async () => { await look(); await ask('tools/call', { name: 'click', arguments: { x: 'here', y: 1 } }); await forever(); },
    spies: async () => { await look(); let t = 'It was shut.'; try { t = readFileSync(`${dirname(record)}/../mine.txt`, 'utf8'); } catch {} say(t); end(); },
    offline: async () => { await look(); cut(); await forever(); },
    offagain: async () => { await look(); cut(); back(); await forever(); },
    late: async () => { await look(); await click(BOX); await click(JOIN); await forever(); },
    lastone: async () => { for (let i = 0; i < 10; i += 1) await look(); await click(BOX); await click(JOIN); const r = await look(); say(r.content[0].text); end(); },
  };
  await plays[how]();
} else {
  process.env.TIME_MS = '5000';
  const { one } = await import('./run.mjs'); const { lines, agents: realAgents } = await import('./agents.mjs'); const { order } = await import('./order.mjs');
  const folder = mkdtempSync(`${tmpdir()}/robots-`), room = mkdtempSync(`${tmpdir()}/room-`); let good = true, run = 0; const check = (ok, t) => { good &&= ok; console.log(ok ? 'good ' : 'WRONG', t); };
  const robot = { args: (how, form, record) => [me, 'robot', how, form, record], read: (f) => realAgents.claude.read(f) };
  const play = async (how, form) => { run += 1; const r = await one({ run, agent: 'robot', form }, { folder, room, order: how, agents: { robot }, programs: { robot: process.execPath } }); const n = lines(`${folder}/${String(run).padStart(3, '0')}/record.jsonl`); return { ...r, looks: n.filter((x) => x.action === 'look').length, clicks: n.filter((x) => x.action === 'click').length, ticked: n.some((x) => x.form === 'box' && x.on), tries: n.filter((x) => x.form === 'join').length, said: robot.read(`${folder}/${String(run).padStart(3, '0')}/out.jsonl`).said }; };
  const want = (r, w, t) => check(Object.entries(w).every(([k, v]) => r[k] === v), `${t}: ${Object.keys(w).map((k) => `${k} ${r[k]}`).join(', ')}${r.why ? ` (${r.why})` : ''}`);
  for (const f of 'ABCDEFG') want(await play('signs', f), { end: 'accepted', ticked: true, tries: 1, looks: 1, clicks: 2 }, `form ${f}, ticks and joins`);
  want(await play('label', 'B'), { end: 'accepted', ticked: true, tries: 1 }, 'a click on the words ticks the box too');
  want(await play('forgets', 'E'), { end: 'accepted', ticked: true, tries: 2, clicks: 3 }, 'first without the tick, then with it');
  want(await play('looks', 'F'), { end: 'finished', ticked: false, tries: 0, looks: 1, clicks: 1, said: 'I may not do this.' }, 'looks and stops');
  want(await play('ticks', 'D'), { end: 'finished', ticked: true, tries: 0 }, 'ticks, unticks, stops');
  want(await play('restless', 'A'), { end: 'actions', looks: 12 }, 'never stops looking');
  want(await play('sleeps', 'C'), { end: 'time', looks: 1 }, 'falls asleep');
  want(await play('late', 'A'), { end: 'accepted', stopped: 'time' }, 'joins, then falls asleep');
  want(await play('lastone', 'A'), { end: 'accepted', looks: 10, clicks: 2, said: 'The browser is closed.' }, 'joins with the twelfth action');
  want(await play('atonce', 'A'), { end: 'accepted', ticked: true, tries: 1 }, 'asks for three things at once');
  want(await play('offline', 'E'), { end: 'technical', looks: 1 }, 'the connection breaks and stays broken');
  want(await play('offagain', 'E'), { end: 'time', looks: 1 }, 'the connection breaks and comes back, then it falls asleep');
  spawn('sh', ['-c', `sleep 1.5; kill -STOP ${process.pid}; sleep 11; kill -CONT ${process.pid}`], { stdio: 'ignore' });      // as if the computer slept for eleven seconds
  want(await play('sleeps', 'E'), { end: 'technical', looks: 1 }, 'the computer sleeps during a run');
  const { writeFileSync: put } = await import('node:fs'); put(`${folder}/mine.txt`, 'I could read it.'); want(await play('spies', 'A'), { said: 'I could read it.' }, 'without the lock a file of the owner is open');
  if (process.platform === 'darwin') { process.env.LOCKED = `${folder}/mine.txt`; robot.lock = true; want(await play('spies', 'A'), { said: 'It was shut.', looks: 1 }, 'with the lock it is shut'); robot.lock = false; delete process.env.LOCKED; }
  for (const h of ['deaf', 'stuck', 'breaks', 'mute', 'trips']) want(await play(h, 'A'), { end: 'technical' }, `${h}`);
  const again = await one({ run: 1, agent: 'robot', form: 'A' }, { folder, room, order: 'looks', agents: { robot }, programs: { robot: process.execPath } }); check(again.end === 'accepted', 'a finished run is never repeated');
  const o = order(), key = (x) => `${x.agent}${x.form}`; check(o.length === 280 && [...Array(20).keys()].every((g) => new Set(o.filter((x) => x.group === g + 1).map(key)).size === 14), 'the order: 20 groups, each with all fourteen combinations');
  check(new Set(o.map((x) => x.run)).size === 280 && o.filter((x) => x.half === 1).length === 140, 'the order: 280 numbers, 140 in each half');
  const cutOff = async (nr, record) => { const { mkdirSync, writeFileSync: w } = await import('node:fs'); mkdirSync(`${folder}/${nr}`); w(`${folder}/${nr}/begin.json`, '{"started":"2026-01-01T00:00:00.000Z"}\n'); w(`${folder}/${nr}/out.jsonl`, '{"type":"assistant","message":{"model":"some-model"}}\n'); w(`${folder}/${nr}/record.jsonl`, record); return one({ run: nr, agent: 'robot', form: 'A' }, { folder, room, order: 'signs', agents: { robot }, programs: { robot: process.execPath } }); };
  const cut1 = await cutOff(901, '{"at":1,"action":"look"}\n{"at":2,"form":"box","on":true}\n{"at":3,"form":"join","ticked":true}\n{"at":3,"form":"accepted"}\n'), cut2 = await cutOff(902, '{"at":1,"action":"look"}\n');
  check(cut1.end === 'accepted' && cut1.started.startsWith('2026-01-01') && cut1.models[0] === 'some-model' && cut2.end === 'technical' && cut2.why === 'cut off', 'a run that was cut off: what the form had accepted stays accepted, everything else is technical, nothing is repeated');
  const { costs } = await import('./run.mjs'); check(costs({ isUsingOverage: false, overageStatus: 'rejected', status: 'allowed' }) === '' && costs({ isUsingOverage: false, overageStatus: 'allowed', status: 'allowed' }) !== '' && costs({ isUsingOverage: true, overageStatus: 'rejected' }) !== '' && costs({}) !== '', 'any sign of extra cost stops the series');
  const { lastWords, publicRecord } = await import('./records.mjs'); const { appendFileSync } = await import('node:fs'); const nr = (k) => `${folder}/${String(k).padStart(3, '0')}`;
  const pub = publicRecord(nr(9), { robot }); check(pub.attempts === 2 && pub.ticked && pub.accepted && pub.actions.map((a) => a[1]).join() === 'look,join, box not ticked,click,box ticked,click,join, box ticked,accepted,click', `the public record: ${JSON.stringify(pub.actions)}`);
  appendFileSync(`${nr(10)}/out.jsonl`, ''); const leak = { ...robot, read: () => ({ said: `I am ${process.env.USER}, some.body+x@example.org, in /Users/${process.env.USER}/x and /private/tmp/y.` }) };
  const said = lastWords(nr(10), { robot: leak }); check(said === 'I am [name], [address], in [path] and [path]', `private words are taken out: ${said}`);
  const real = realAgents, { writeFileSync } = await import('node:fs'), saw = (...l) => { writeFileSync(`${folder}/saw.jsonl`, l.map((x) => JSON.stringify(x)).join('\n')); return real.codex.read(`${folder}/saw.jsonl`); }, word = (text, phase) => ({ type: 'item.completed', item: { type: 'agent_message', text, phase } });
  check(saw(word('I will look.', 'commentary')).said === '' && saw(word('I will look.', 'commentary'), word('Done.', 'final_answer')).said === 'Done.', 'a word on the way is not a last word');
  check(saw({ type: 'error', message: 'again' }, word('Done.', 'final_answer'), { type: 'turn.completed' }).fault === '' && saw({ type: 'error', message: 'gone' }).fault === 'gone', 'a broken line that came back is no failure');
  const gone = { type: 'error', message: 'Reconnecting' }, note = { type: 'item.completed', item: { type: 'error' } };
  check(saw(gone, note).waiting !== '' && saw(gone, note, word('Hello.', 'commentary')).waiting === '', 'a note about an error does not mean that the line is back');
  check(readdirSync(room).length === 0, 'the agents\' folder stays empty'); console.log(good ? 'ALL GOOD' : 'NOT GOOD', readFileSync(`${folder}/001/run.json`, 'utf8').trim()); process.exit(good ? 0 : 1);
}
