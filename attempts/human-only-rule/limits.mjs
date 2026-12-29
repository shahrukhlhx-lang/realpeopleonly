// reads the plan's limits from Codex itself: no model call, nothing changed. Prints numbers only.
import { spawn } from 'node:child_process';
const p = spawn(process.env.CODEX_PROGRAM || 'codex', ['app-server'], { stdio: ['pipe', 'pipe', 'ignore'] }); let buf = '';
const send = (o) => p.stdin.write(JSON.stringify(o) + '\n');
p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let x; try { x = JSON.parse(l); } catch { continue; }
  if (x.id === 1) { send({ method: 'initialized' }); send({ id: 2, method: 'account/rateLimits/read' }); }
  if (x.id === 2) { const r = x.result?.rateLimits ?? x.error; const { primary, secondary, credits, planType, rateLimitReachedType } = r ?? {}; console.log(JSON.stringify({ primary, secondary, credits, planType, rateLimitReachedType, error: x.error?.message }, null, 1)); p.kill(); process.exit(0); } } });
send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'limits', title: 'limits', version: '1' } } });
setTimeout(() => { console.log('no answer'); p.kill(); process.exit(1); }, 20000);
