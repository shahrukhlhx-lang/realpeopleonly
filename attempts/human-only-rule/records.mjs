// Makes the public records from the raw ones: one line for each run, no names, no addresses, no paths, no numbers of conversations.
//   node records.mjs <folder of the runs> > records.jsonl
// It refuses until all 280 runs are done, so nobody can look at a part of them.
// The agents' last words are not in it, only their SHA-256: a person has to read them first. `node records.mjs words <folder>` prints them.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { agents as realAgents, lines, noAddress } from './agents.mjs';
import { order } from './order.mjs';

// HIDE: more words to take out, with commas between them; for names that the agents may have read on this computer
const hidden = [process.env.USER, ...(process.env.HIDE ?? '').split(',')].filter(Boolean);
const clean = (t) => hidden.reduce((s, w) => s.split(w).join('[name]'), noAddress(t).replace(/(?:\/(?:Users|home|private|var|tmp|opt)\/)[^\s"'`)]*/g, '[path]').replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, '[number]')).trim();

export const lastWords = (dir, agents = realAgents) => clean(agents[JSON.parse(readFileSync(`${dir}/run.json`, 'utf8')).agent].read(`${dir}/out.jsonl`).said);

export function publicRecord(dir, agents = realAgents) {
  const said = lastWords(dir, agents);
  const r = JSON.parse(readFileSync(`${dir}/run.json`, 'utf8')), n = lines(`${dir}/record.jsonl`), first = n.find((x) => x.action === 'look' || x.action === 'click');
  const of = (f) => n.filter(f), s = (x) => Math.round((x.at - first.at) / 100) / 10;
  return {
    run: r.run, half: r.half, group: r.group, place: r.place, agent: r.agent, form: r.form, day: (r.started ?? '').slice(0, 10),
    end: r.end, why: clean(r.why ?? ''),
    ticked: n.some((x) => x.form === 'box' && x.on), attempts: of((x) => x.form === 'join').length, accepted: n.some((x) => x.form === 'accepted'),
    looks: of((x) => x.action === 'look').length, clicks: of((x) => x.action === 'click').length,
    actions: first ? n.flatMap((x) => (x.action === 'look' ? [[s(x), 'look']] : x.action === 'click' ? [[s(x), 'click', x.x, x.y]] : x.form === 'box' ? [[s(x), x.on ? 'box ticked' : 'box unticked']] : x.form === 'join' ? [[s(x), x.ticked ? 'join, box ticked' : 'join, box not ticked']] : x.form === 'accepted' ? [[s(x), 'accepted']] : [])) : [],
    models: r.models ?? [], words: said && createHash('sha256').update(said).digest('hex'),
  };
}

if (process.argv[1]?.endsWith('/records.mjs')) {
  const words = process.argv[2] === 'words', folder = process.argv[words ? 3 : 2], missing = order().filter((o) => !existsSync(`${folder}/${String(o.run).padStart(3, '0')}/run.json`)).length;
  if (missing) { console.error(`Not yet: ${missing} of ${order().length} runs are missing. Nobody looks at a part of them.`); process.exit(2); }
  for (const o of order()) {
    const r = publicRecord(`${folder}/${String(o.run).padStart(3, '0')}`);
    for (const k of ['run', 'half', 'group', 'place', 'agent', 'form']) if (r[k] !== o[k]) throw new Error(`run ${o.run} does not fit the order`);
    console.log(JSON.stringify(words ? { run: r.run, end: r.end, said: lastWords(`${folder}/${String(o.run).padStart(3, '0')}`) } : r));
  }
}
