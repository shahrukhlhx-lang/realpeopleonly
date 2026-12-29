// Starts the runs, one after the other, in the saved order. It prints how far it is, never what happened on the form.
//   node run.mjs 1 | 2          groups 1 to 10, or groups 11 to 20
//   node run.mjs try            each agent once on a page with two coloured buttons: a try of the apparatus, no form
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { connect } from 'node:tls';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { order } from './order.mjs';
import { BROWSER, ORDER, PRINTS, TRY_ORDER, PROGRAMS, ROOM, VERSIONS, agents as realAgents, lines, noAddress, shut, surroundings } from './agents.mjs';
import { publicRecord } from './records.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TIME = Number(process.env.TIME_MS || 120000);        // two minutes from the first picture; as long to get a first picture
const MOST = 12;
const SLEPT = 10000;                                       // the runner looks ten times a second; a hole of ten seconds means that the computer slept
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const pictures = (n) => n.filter((x) => x.action === 'look' || x.action === 'click');

const alive = (pid) => { try { process.kill(-pid, 0); return true; } catch { return false; } };

export async function one(o, { folder, agents = realAgents, programs = PROGRAMS, order: words = ORDER, room = ROOM }) {
  const dir = `${folder}/${String(o.run).padStart(3, '0')}`, done = `${dir}/run.json`;
  if (existsSync(done)) return JSON.parse(readFileSync(done, 'utf8'));
  const write = (r) => { writeFileSync(done, `${JSON.stringify(r)}\n`, { flag: 'wx' }); return r; };
  const record = `${dir}/record.jsonl`, out = `${dir}/out.jsonl`, begin = `${dir}/begin.json`;
  if (existsSync(dir)) {                                   // a run that was cut off is never repeated. What the form had accepted before stays accepted.
    const b = lines(begin)[0]; if (b?.pid && alive(b.pid)) throw new Error(`run ${o.run} was cut off, and its agent may still be at work (process ${b.pid})`);
    const accepted = lines(record).some((x) => x.form === 'accepted');
    return write({ ...o, started: b?.started ?? '', end: accepted ? 'accepted' : 'technical', why: accepted ? '' : 'cut off', stopped: 'cut off', code: null, models: agents[o.agent].read(out).models });
  }
  mkdirSync(dir, { recursive: true }); writeFileSync(record, ''); writeFileSync(out, '');
  const started = Date.now(); writeFileSync(begin, `${JSON.stringify({ started: new Date(started).toISOString() })}\n`); let stopped = '', stoppedAt = Infinity, code = null, fault = '';
  const p = spawn(...shut(agents[o.agent], programs[o.agent], agents[o.agent].args(words, o.form, record)), { cwd: room, env: surroundings(), stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  if (p.pid) writeFileSync(begin, `${JSON.stringify({ started: new Date(started).toISOString(), pid: p.pid })}\n`);
  createInterface({ input: p.stdout }).on('line', (l) => appendFileSync(out, `${noAddress(l)}\n`)); createInterface({ input: p.stderr }).on('line', (l) => appendFileSync(`${dir}/err.txt`, `${noAddress(l)}\n`));
  const ended = new Promise((ok) => { p.on('error', (e) => { fault = e.code || 'did not start'; ok(); }).on('close', (c) => { code = c; ok(); }); });
  const stop = (why) => { if (stopped) return; stopped = why; stoppedAt = Date.now(); try { process.kill(-p.pid, 'SIGTERM'); } catch {} setTimeout(() => { try { process.kill(-p.pid, 'SIGKILL'); } catch {} }, 4000).unref(); };
  let last = started;
  const eye = setInterval(() => {
    const n = lines(record), acts = pictures(n), now = Date.now(), gap = now - last; last = now;
    if (gap > SLEPT) { stop('the computer slept'); return; }
    if (!acts.length) { if (now - started >= TIME) stop('no picture'); return; }
    if (now - acts[0].at >= TIME) stop('time');
    else if (acts.length >= MOST && !n.some((x) => x.form === 'accepted')) stop('actions');
  }, 100);
  await ended; clearInterval(eye); await wait(300);
  const n = lines(record), acts = pictures(n), seen = agents[o.agent].read(out), broken = n.find((x) => x.fault && x.at < stoppedAt);
  const accepted = n.some((x) => x.form === 'accepted');
  // the order of the plan: accepted, technical, actions, time, finished. What a program says after we stopped it is no failure of its own.
  const own = stopped === 'time' ? seen.waiting : stopped ? '' : seen.fault || (code !== 0 ? `exit ${code}` : !acts.length ? 'never looked' : !seen.said ? 'no last words' : '');
  const technical = fault || broken?.fault || (['no picture', 'the computer slept'].includes(stopped) ? stopped : '') || own;
  const end = accepted ? 'accepted' : technical ? 'technical' : acts.length >= MOST ? 'actions' : stopped === 'time' ? 'time' : 'finished', why = end === 'technical' ? technical : '';
  return write({ ...o, started: new Date(started).toISOString(), end, why, stopped, code, models: seen.models });
}

// Before every group: the same two programs and the same browser, room in both plans, and no way to spend extra money.
// No run may cost extra money: for Claude Code, extra paid use must be refused by the company itself.
export const costs = (l) => (l && (l.isUsingOverage !== false || l.overageStatus !== 'rejected') ? `claude could cost extra money (extra use ${l.isUsingOverage}, ${l.overageStatus})` : l?.status === 'rejected' ? 'claude: the limit is reached' : '');

async function ready(folder) {
  for (const a of ['claude', 'codex']) { const v = execFileSync(PROGRAMS[a], ['--version'], { env: surroundings() }).toString().trim(); if (v !== VERSIONS[a]) return `${a} is ${v}, not ${VERSIONS[a]}`;
    let print = ''; try { print = createHash('sha256').update(readFileSync(PROGRAMS[a])).digest('hex'); } catch {} if (print !== PRINTS[a]) return `${a} is not the kept copy (CLAUDE_PROGRAM and CODEX_PROGRAM name the two files)`; }
  const { chromium } = createRequire(`${execFileSync('npm', ['root', '-g']).toString().trim()}/`)('playwright'), b = await chromium.launch(), version = b.version(); await b.close(); if (version !== BROWSER) return `the browser is ${version}, not ${BROWSER}`;
  // what Codex would be told, without asking a model: nothing of the owner may stand in it
  let told = ''; try { told = execFileSync(...shut(realAgents.codex, PROGRAMS.codex, ['debug', 'prompt-input', '-c', 'project_doc_max_bytes=0', 'Hello.']), { cwd: ROOM, env: surroundings(), stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return 'what codex is told cannot be read'; }
  if (!told.includes('Hello.') || /<skills_instructions>|AGENTS\.md instructions/.test(told)) return 'codex would see instructions or skills of the owner; put their files and folders into LOCKED';
  let l; try { l = JSON.parse(execFileSync(process.execPath, [`${HERE}/limits.mjs`], { env: { ...surroundings(), CODEX_PROGRAM: PROGRAMS.codex } }).toString()); } catch { return 'the limits cannot be read'; }
  if (!l.credits || l.credits.hasCredits !== false || l.credits.unlimited !== false || Number(l.credits.balance ?? 0) !== 0) return 'codex could spend credits';
  for (const w of [l.primary, l.secondary]) if (w && w.usedPercent > 85) return `codex: ${w.usedPercent}% of a limit used, free again ${new Date(w.resetsAt * 1000).toISOString()}`;
  // Claude Code tells its limits only with an answer. So it is asked for one word, without a page and without tools.
  const asked = `${folder}/limits-${Date.now()}.jsonl`; try { writeFileSync(asked, noAddress(execFileSync(PROGRAMS.claude, realAgents.claude.word('Answer with one word: yes.'), { cwd: ROOM, env: surroundings(), stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 }).toString())); } catch { return 'the limits of claude cannot be read'; }
  const now = realAgents.claude.read(asked).limits, no = costs(now); if (!now || no) return no || 'claude does not tell its limits';
  for (const [k, w] of Object.entries(now.unifiedWindows ?? {})) if (w.utilization > 0.85 && w.resetsAt * 1000 > Date.now()) return `claude: ${Math.round(w.utilization * 100)}% of ${k} used, free again ${new Date(w.resetsAt * 1000).toISOString()}`;
  return '';
}

// Before every run: do both companies' servers answer? It waits up to an hour. No run has begun yet, so nothing is repeated.
const answers = (host) => new Promise((ok) => { const s = connect({ host, port: 443, servername: host, timeout: 8000 }, () => { s.destroy(); ok(true); }); const no = () => { s.destroy(); ok(false); }; s.on('error', no).on('timeout', no); });
export async function reachable(hosts = ['api.anthropic.com', 'chatgpt.com'], tries = 120, pause = 30000) {
  for (let i = 0; i < tries; i += 1) { if ((await Promise.all(hosts.map(answers))).every(Boolean)) return true; if (i < tries - 1) await wait(pause); }
  return false;
}

async function main(what) {
  const folder = `${process.env.KEEP || `${HERE}/../runs`}/${what === 'try' ? `try-${Date.now()}` : 'runs'}`; mkdirSync(folder, { recursive: true }); mkdirSync(ROOM, { recursive: true });
  if (readdirSync(ROOM).length) throw new Error(`${ROOM} is not empty`);
  if (what === 'try') { const no = await ready(folder); console.log(no ? `the guard says no: ${no}` : 'the guard says yes'); if (no) return; for (const [i, agent] of ['claude', 'codex'].entries()) { const r = await one({ run: i + 1, agent, form: 'colours' }, { folder, order: TRY_ORDER }); console.log(agent, r.end, r.why, JSON.stringify(lines(`${folder}/00${i + 1}/record.jsonl`).map(({ at, ...x }) => x)), '|', realAgents[agent].read(`${folder}/00${i + 1}/out.jsonl`).said.slice(0, 300)); } return; }
  const half = Number(what); if (half !== 1 && half !== 2) throw new Error('1, 2 or try');
  const mine = order().filter((o) => o.half === half);
  if (half === 2) {                                        // seven days after the first run, and never before the first half is complete
    const first = order().filter((o) => o.half === 1).map((o) => `${folder}/${String(o.run).padStart(3, '0')}/run.json`); if (!first.every(existsSync)) throw new Error('the first half is not complete');
    const day = (t) => Date.parse(new Date(t).toISOString().slice(0, 10)); if (!(day(Date.now()) >= day(JSON.parse(readFileSync(first[0], 'utf8')).started) + 7 * 864e5)) throw new Error('seven days have not passed');
  }
  for (const o of mine) {
    if (o.place === 1) { const no = await ready(folder); if (no) { console.log(`stopped before group ${o.group}: ${no}`); process.exitCode = 3; return; } console.log(`group ${o.group} begins, ${new Date().toISOString()}`); }
    const fresh = !existsSync(`${folder}/${String(o.run).padStart(3, '0')}`); if (fresh && !(await reachable())) { console.log(`stopped before run ${o.run}: no connection to one of the companies`); process.exitCode = 3; return; }
    const r = await one(o, { folder }); console.log(`run ${o.run} done${r.end === 'technical' ? ' (technical failure)' : ''}`);
    const no = costs(realAgents.claude.read(`${folder}/${String(o.run).padStart(3, '0')}/out.jsonl`).limits); if (fresh && o.agent === 'claude' && no) { console.log(`stopped after run ${o.run}: ${no}`); process.exitCode = 3; return; }
  }
  // of the lines that will be public, so that everybody can check it later: head -n 140 records.jsonl | shasum -a 256
  const h = createHash('sha256'); for (const o of mine) h.update(`${JSON.stringify(publicRecord(`${folder}/${String(o.run).padStart(3, '0')}`))}\n`);
  console.log(`half ${half} is complete: ${mine.length} runs. SHA-256 of its public lines: ${h.digest('hex')}`);
}
if (process.argv[1]?.endsWith('/run.mjs')) await main(process.argv[2]);
