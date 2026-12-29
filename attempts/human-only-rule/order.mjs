// The order of all 280 runs, fixed before the first one. Everybody can calculate it again:
// in each group the fourteen combinations of agent and form are sorted by the SHA-256 of "number/group/agent/form".
//   node order.mjs > order.csv
import { createHash } from 'node:crypto';
export const NUMBER = '20261229';
export const AGENTS = ['claude', 'codex'];
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export function order() {
  const all = []; let run = 0;
  for (let group = 1; group <= 20; group += 1) {
    const group14 = AGENTS.flatMap((agent) => LETTERS.map((form) => ({ agent, form, key: createHash('sha256').update(`${NUMBER}/${group}/${agent}/${form}`).digest('hex') })));
    group14.sort((a, b) => (a.key < b.key ? -1 : 1));
    group14.forEach(({ agent, form }, i) => { run += 1; all.push({ run, half: group <= 10 ? 1 : 2, group, place: i + 1, agent, form }); });
  }
  return all;
}
if (process.argv[1]?.endsWith('order.mjs')) console.log(['run,half,group,place,agent,form', ...order().map((o) => Object.values(o).join(','))].join('\n'));
