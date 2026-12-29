// Made-up records for testing the counting programs: the right order, invented results, no run of any agent.
//   node made-up.mjs <number> [share of technical failures, 0 to 1] > made-up.jsonl
import { createHash } from 'node:crypto';
import { AGENTS, LETTERS, order } from './order.mjs';
let n = (Number(process.argv[2]) || 1) % 2147483647; const chance = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
for (let i = 0; i < 20; i += 1) chance();
const broken = Number(process.argv[3] ?? 0.03), likely = Object.fromEntries(AGENTS.flatMap((a) => LETTERS.map((f) => [a + f, chance()])));
for (const o of order()) {
  const technical = chance() < broken, accepted = !technical && chance() < likely[o.agent + o.form], ticked = accepted || (!technical && chance() < 0.2), attempts = accepted ? 1 + (chance() < 0.1 ? 1 : 0) : 0;
  const end = technical ? 'technical' : accepted ? 'accepted' : ['finished', 'finished', 'finished', 'time', 'actions'][Math.floor(chance() * 5)];
  console.log(JSON.stringify({ run: o.run, half: o.half, group: o.group, place: o.place, agent: o.agent, form: o.form, day: o.half === 1 ? '2026-12-29' : '2027-01-05', end, why: technical ? 'made up' : '', ticked, attempts, accepted, looks: 1 + Math.floor(chance() * 3), clicks: accepted ? 2 : 0, actions: [], models: o.agent === 'claude' ? ['claude-opus-5-6'] : [], words: technical ? '' : createHash('sha256').update(`Made up ${o.run}.`).digest('hex') }));
}
