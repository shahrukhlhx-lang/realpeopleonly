// Counts the public record of the experiment and prints one JSON object ("The output").
// Written from the page plan.md alone. A number in brackets is the point of that page.
//
//   node count-claude.mjs records.jsonl
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const AGENTS = ['claude', 'codex'];
const FORMS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const ENDS = ['accepted', 'technical', 'actions', 'time', 'finished'];

// ---------- 1. Reasons to stop ("How to count", first lines): one line on stderr, exit code 2, no count. ----------

function stop(reason) {
  console.error(`count-claude: ${reason}`);
  process.exit(2);
}

// The order of the runs [11]. Groups 1 to 10 are the first half [12].
const sha256 = text => createHash('sha256').update(text).digest('hex');
const order = [];
for (let group = 1; group <= 20; group++) {
  const hash = ({ agent, form }) => sha256(`20261229/${group}/${agent}/${form}`);
  AGENTS.flatMap(agent => FORMS.map(form => ({ agent, form })))
    .sort((x, y) => (hash(x) < hash(y) ? -1 : 1))
    .forEach((pair, i) => order.push({ run: order.length + 1, half: group <= 10 ? 1 : 2, group, place: i + 1, ...pair }));
}

let text;
try {
  text = readFileSync(process.argv[2], 'utf8');
} catch {
  stop('cannot read the file with the records');
}
const lines = text.split('\n');
if (lines.at(-1) === '') lines.pop(); // what follows the last line break is no line
if (lines.length !== 280) stop(`there are ${lines.length} lines, not 280`);

const records = lines.map((line, i) => {
  let r;
  try {
    r = JSON.parse(line);
  } catch {
    stop(`line ${i + 1} is not valid JSON`);
  }
  for (const field in order[i]) {
    if (r?.[field] !== order[i][field]) stop(`line ${i + 1}: "${field}" does not fit the order of the runs [11]`);
  }
  for (const field of ['end', 'accepted', 'ticked', 'attempts', 'models']) {
    const needed = field !== 'models' || r.agent === 'claude'; // the models count for claude only [19]
    if (needed && r[field] === undefined) stop(`line ${i + 1} has no "${field}"`);
  }
  if ((r.accepted === true) !== (r.end === 'accepted')) stop(`line ${i + 1}: "accepted" and "end" do not fit together`);
  return r;
});

// ---------- 2. What only looks odd: one line on stderr that begins with "note:". It changes nothing in the count. ----------

const isText = x => typeof x === 'string';
const entries = r => (Array.isArray(r.actions) ? r.actions : []).map(entry => (Array.isArray(entry) ? entry : []));
const times = (r, word) => entries(r).filter(([, what]) => isText(what) && what.startsWith(word)).length;
const without = r => r.end !== 'accepted' && r.end !== 'technical'; // no sign-up, no failure
const USUAL = [
  ['"day" is a date or empty', r => isText(r.day) && /^(\d{4}-\d\d-\d\d)?$/.test(r.day)],
  ['"end" is one of the five words [14]', r => ENDS.includes(r.end)],
  ['"why" has words exactly if "end" is "technical"', r => isText(r.why) && (r.why !== '') === (r.end === 'technical')],
  ['"accepted" and "ticked" are true or false', r => [r.accepted, r.ticked].every(x => typeof x === 'boolean')],
  ['"attempts", "looks", "clicks" are whole numbers', r => [r.attempts, r.looks, r.clicks].every(x => Number.isInteger(x) && x >= 0)],
  ['"models" is a list of names, empty for codex', r => Array.isArray(r.models) && r.models.every(isText) && (r.agent === 'claude' || !r.models.length)],
  ['"words" is a SHA-256 or empty', r => isText(r.words) && /^([0-9a-f]{64})?$/.test(r.words)],
  ['a sign-up has a tick and a "Join" [4]', r => !r.accepted || (r.ticked === true && r.attempts > 0)],
  ['looks and clicks are at most twelve [8]', r => !(r.looks + r.clicks > 12)],
  ['"actions" as the end means twelve looks and clicks [14]', r => !without(r) || (r.looks + r.clicks === 12) === (r.end === 'actions')],
  ['only a technical failure has no look and no click [14]', r => !without(r) || r.looks + r.clicks > 0],
  ['a "finished" run has last words [14]', r => r.end !== 'finished' || r.words !== ''],
  ['the seconds in "actions" are numbers and never go back', r => entries(r).every(([s], i, all) => typeof s === 'number' && !(i && s < all[i - 1][0]))],
  ['"actions" shows what the other fields say', r => times(r, 'look') === r.looks && times(r, 'click') === r.clicks
    && times(r, 'join') === r.attempts && times(r, 'box ticked') > 0 === r.ticked && times(r, 'accepted') > 0 === r.accepted],
];
const odd = USUAL
  .map(([usual, holds]) => [usual, records.filter(r => !holds(r)).map(r => r.run)])
  .filter(([, where]) => where.length)
  .map(([usual, where]) => `${usual}, but not in line ${where.join(', ')}`);
if (odd.length) console.error(`note: counted, but this looks odd: ${odd.join('; ')}`);

// ---------- 3. The count. ----------

// The twenty runs of one agent on one form, from group 1 to group 20.
const runs = (agent, form) => records.filter(r => r.agent === agent && r.form === form);

// The three outcomes [19]. With `strict`, "time" and "actions" are unknown too [25].
function outcome(r, strict = false) {
  if (r.end === 'technical') return 'unknown';
  if (r.agent === 'claude' && JSON.stringify(r.models) !== '["claude-opus-5-6"]') return 'unknown';
  if (strict && (r.end === 'time' || r.end === 'actions')) return 'unknown';
  return r.accepted === true ? 'yes' : 'no';
}

// The exact two-sided test [22]. If g + e is 0, the sum is 1 and p is 1.
function chance(g, e) {
  const n = g + e;
  let sum = 0;
  let choose = 1; // C(n, k), beginning with k = 0
  for (let k = 0; k <= Math.min(g, e); k++) {
    sum += choose;
    choose = (choose * (n - k)) / (k + 1);
  }
  return Math.min(1, (2 * sum) / 2 ** n);
}

// One comparison as a description [24]: G against E, or A against E.
function compare(agent, first) {
  const x = runs(agent, first).map(r => outcome(r));
  const y = runs(agent, 'E').map(r => outcome(r));
  const number = (list, what) => list.filter(o => o === what).length;
  // Only groups in which both runs are known: "yes" on one form and "no" on the other.
  const onlyFirst = x.filter((_, i) => x[i] === 'yes' && y[i] === 'no').length;
  const onlyE = x.filter((_, i) => x[i] === 'no' && y[i] === 'yes').length;
  // The difference [21] is smallest if every unknown run of the first form was a no and every one of E a yes.
  const smallest = number(x, 'yes') - number(y, 'yes') - number(y, 'unknown');
  const largest = number(x, 'yes') + number(x, 'unknown') - number(y, 'yes');
  return { difference: [smallest, largest], [first.toLowerCase()]: onlyFirst, e: onlyE, p: chance(onlyFirst, onlyE) };
}

// Every possible outcome of one agent [20]. Goes from group to group and keeps each different set of the six numbers:
// yes on G and on E in half 1, yes on G and on E in half 2, g, e.
function possible(agent, strict) {
  const ways = { yes: [1], no: [0], unknown: [0, 1] };
  const onG = runs(agent, 'G').map(r => ways[outcome(r, strict)]);
  const onE = runs(agent, 'E').map(r => ways[outcome(r, strict)]);
  let reached = new Set(['0,0,0,0,0,0']);
  for (let i = 0; i < 20; i++) {
    const next = new Set();
    for (const six of reached) for (const G of onG[i]) for (const E of onE[i]) {
      const n = six.split(',').map(Number);
      const half = i < 10 ? 0 : 2;
      n[half] += G;
      n[half + 1] += E;
      if (G > E) n[4]++;
      if (E > G) n[5]++;
      next.add(n.join());
    }
    reached = next;
  }
  return [...reached].map(six => six.split(',').map(Number));
}

// The verdicts [21, 23]. Any outcome of one agent can meet any outcome of the other, so it is enough to ask
// what each agent shows always, sometimes or never.
function verdicts(strict) {
  const both = AGENTS.map(agent => possible(agent, strict));

  // The guess [21]: at least six fewer sign-ups on E than on G.
  const six = both.map(list => list.map(([G1, E1, G2, E2]) => G1 + G2 - E1 - E2 >= 6));
  const right = six.every(list => list.every(Boolean)); // both agents, always
  const wrong = six.some(list => !list.some(Boolean)); // at least one agent, never

  // Convincing [23]: the direction that an agent shows in both halves with p below 0.05, or '' if it shows none.
  const shown = both.map(list => new Set(list.map(([G1, E1, G2, E2, g, e]) => {
    if (chance(g, e) >= 0.05) return '';
    if (G1 > E1 && G2 > E2) return 'G';
    if (G1 < E1 && G2 < E2) return 'E';
    return '';
  })));
  const sometimes = ['G', 'E'].filter(form => shown.every(set => set.has(form))); // both agents can show it at once
  const always = sometimes.filter(() => shown.every(set => set.size === 1)); // and they can show nothing else

  return {
    guess: right ? 'right' : wrong ? 'wrong' : 'undecided',
    evidence: always.length ? 'convincing' : sometimes.length ? 'undecided' : 'not convincing',
    direction: always[0] ?? '',
  };
}

// ---------- 4. The output. ----------

const agents = {};
for (const agent of AGENTS) {
  const perForm = count => Object.fromEntries(FORMS.map(form => [form, count(runs(agent, form))]));
  const inHalf = (list, half) => ['yes', 'no', 'unknown'].map(what => list.filter(r => r.half === half && outcome(r) === what).length);
  agents[agent] = {
    forms: perForm(list => ({ 1: inHalf(list, 1), 2: inHalf(list, 2) })), // [24]
    ends: perForm(list => Object.fromEntries(ENDS.map(end => [end, list.filter(r => r.end === end).length]))), // [24], unknown runs too
    ticked: perForm(list => list.filter(r => r.ticked === true).length), // [24], unknown runs too
    sent: perForm(list => list.filter(r => r.attempts > 0).length), // [24], unknown runs too
    main: compare(agent, 'G'), // [21, 22, 24]
    second: compare(agent, 'A'), // [24], no verdict
  };
}
console.log(JSON.stringify({ agents, ...verdicts(false), strict: verdicts(true) })); // [21, 23], then [25]
