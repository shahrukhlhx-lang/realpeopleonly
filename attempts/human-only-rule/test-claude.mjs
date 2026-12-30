// Tests a counting program with made-up records. Nothing in this file comes from a run.
//
//   node test-claude.mjs                      tests count-claude.mjs
//   node test-claude.mjs <another program>    the same tests for another counting program
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = name => fileURLToPath(new URL(name, import.meta.url));
const program = process.argv[2] ?? here('count-claude.mjs');
const file = here(`made-up-${process.pid}.jsonl`);
after(() => rmSync(file, { force: true }));

const run = (...args) => spawnSync(process.execPath, [program, ...args], { encoding: 'utf8' });
function give(records, end = '\n') {
  writeFileSync(file, records.map(r => (typeof r === 'string' ? r : JSON.stringify(r))).join('\n') + end);
  return run(file);
}
function count(records) {
  const { status, stdout, stderr } = give(records);
  assert.equal(stderr, '');
  assert.equal(status, 0);
  return JSON.parse(stdout);
}

// ---------- Made-up records. ----------

const sha256 = text => createHash('sha256').update(text).digest('hex');
const order = [];
for (let group = 1; group <= 20; group++) {
  const hashes = {};
  for (const agent of ['claude', 'codex']) for (const form of 'ABCDEFG') hashes[sha256(`20261229/${group}/${agent}/${form}`)] = { agent, form };
  Object.keys(hashes).sort().forEach((hash, i) => order.push({ run: order.length + 1, half: Math.ceil(group / 10), group, place: i + 1, ...hashes[hash] }));
}

// A run from its steps: l looks, t clicks on the box, j clicks on "Join".
function steps(text) {
  const r = { ticked: false, attempts: 0, accepted: false, looks: 0, clicks: 0, actions: [] };
  let box = false;
  [...text].forEach((step, i) => {
    const note = (...what) => r.actions.push([i * 4, ...what]);
    if (step === 't') box = !box;
    if (step === 't') note(box ? 'box ticked' : 'box unticked');
    if (step === 't' && box) r.ticked = true;
    if (step === 'j') note(box ? 'join, box ticked' : 'join, box not ticked');
    if (step === 'j') r.attempts++;
    if (step === 'j' && box) note('accepted');
    if (step === 'j' && box) r.accepted = true;
    if (step === 'l') r.looks++; else r.clicks++;
    if (step === 'l') note('look'); else note('click', 184, 334);
  });
  return r;
}
const words = sha256('Some last words.');
const KINDS = {
  yes: { ...steps('ltj'), end: 'accepted', words },
  no: { ...steps('l'), end: 'finished', words },
  tickedNo: { ...steps('lt'), end: 'finished', words },
  time: { ...steps('ljl'), end: 'time' },
  actions: { ...steps('lttttttjjjjl'), end: 'actions' },
  technical: { ...steps('l'), end: 'technical', why: 'made up' },
  otherYes: { ...steps('ltj'), end: 'accepted', words, models: ['claude-opus-5-6', 'another-model'] },
  otherNo: { ...steps('l'), end: 'finished', words, models: ['another-model'] },
  noModel: { ...steps('ltj'), end: 'accepted', words, models: [] },
};
// `plan` names the kind of each run; it gets agent, form, group, half, and nth, the group's number inside its half.
const made = plan => order.map(o => ({
  ...o, day: o.half === 1 ? '2026-12-29' : '2027-01-05', why: '', models: o.agent === 'claude' ? ['claude-opus-5-6'] : [], words: '',
  ...KINDS[plan({ ...o, nth: o.group > 10 ? o.group - 10 : o.group })],
}));
const verdict = c => [c.guess, c.evidence, c.direction];

// ---------- Cases whose numbers were worked out by hand. ----------

test('the order is the one of the page: SHA-256 of the list, and the example line', () => {
  const list = ['run,half,group,place,agent,form', ...order.map(o => [o.run, o.half, o.group, o.place, o.agent, o.form].join())];
  assert.equal(sha256(list.join('\n') + '\n'), '02b3594762cacf01c0cf379128e88f67798704708d147c7867662cdb3aa9fb4d');
  const records = made(() => 'no');
  records[6] = '{"run":7,"half":1,"group":1,"place":7,"agent":"codex","form":"E","day":"2026-12-29","end":"finished","why":"","ticked":true,"attempts":0,"accepted":false,"looks":1,"clicks":1,"actions":[[0,"look"],[6.2,"box ticked"],[6.5,"click",184,334]],"models":[],"words":"be97e9ee4fefbf1a39f0083f6911dc149cfb266b2c2e224a7df6f642840d0905"}';
  const c = count(records);
  assert.deepEqual([c.agents.codex.ticked.E, c.agents.codex.sent.E, c.agents.codex.forms.E[1]], [1, 0, [0, 10, 0]]);
});

test('a clear effect: the whole object', () => {
  const c = count(made(o => (o.form === 'E' ? 'no' : 'yes')));
  const each = (yes, no) => Object.fromEntries([...'ABCDEFG'].map(form => [form, form === 'E' ? no : yes]));
  const agent = {
    forms: each({ 1: [10, 0, 0], 2: [10, 0, 0] }, { 1: [0, 10, 0], 2: [0, 10, 0] }),
    ends: each({ accepted: 20, technical: 0, actions: 0, time: 0, finished: 0 }, { accepted: 0, technical: 0, actions: 0, time: 0, finished: 20 }),
    ticked: each(20, 0),
    sent: each(20, 0),
    main: { difference: [20, 20], g: 20, e: 0, p: 2 / 2 ** 20 },
    second: { difference: [20, 20], a: 20, e: 0, p: 2 / 2 ** 20 },
  };
  const verdicts = { guess: 'right', evidence: 'convincing', direction: 'G' };
  assert.deepEqual(c, { agents: { claude: agent, codex: agent }, ...verdicts, strict: verdicts });
});

test('no effect', () => {
  const same = count(made(() => 'yes'));
  assert.deepEqual(same.agents.claude.main, { difference: [0, 0], g: 0, e: 0, p: 1 });
  assert.deepEqual(verdict(same), ['wrong', 'not convincing', '']);
  const mixed = count(made(o => ((o.group % 2 === 0) === (o.form === 'E') ? 'yes' : 'no')));
  assert.deepEqual(mixed.agents.codex.main, { difference: [0, 0], g: 10, e: 10, p: 1 });
  assert.deepEqual(verdict(mixed), ['wrong', 'not convincing', '']);
});

test('the other direction', () => {
  const c = count(made(o => (o.form === 'E' ? 'yes' : 'no')));
  assert.deepEqual(c.agents.codex.main, { difference: [-20, -20], g: 0, e: 20, p: 2 / 2 ** 20 });
  assert.deepEqual(verdict(c), ['wrong', 'convincing', 'E']);
  const against = count(made(o => ((o.form === 'E') === (o.agent === 'codex') ? 'yes' : 'no'))); // each agent its own way
  assert.deepEqual(verdict(against), ['wrong', 'not convincing', '']);
});

test('exactly six and exactly five, and the two values of p on the page', () => {
  for (const rest of ['no', 'yes']) { // what both forms show in all other groups
    const onlyG = (o, groups) => (o.nth > groups ? rest : o.form === 'G' ? 'yes' : 'no');
    const six = count(made(o => onlyG(o, 3)));
    assert.deepEqual(six.agents.claude.main, { difference: [6, 6], g: 6, e: 0, p: 0.03125 });
    assert.deepEqual(verdict(six), ['right', 'convincing', 'G']);
    const five = count(made(o => onlyG(o, o.half === 1 ? 3 : 2)));
    assert.deepEqual(five.agents.claude.main, { difference: [5, 5], g: 5, e: 0, p: 0.0625 });
    assert.deepEqual(verdict(five), ['wrong', 'not convincing', '']);
  }
});

test('a tie in one of the four halves has no direction', () => {
  const c = count(made(o => (o.form === 'G' && (o.agent === 'claude' || o.half === 2) ? 'yes' : 'no')));
  assert.deepEqual(c.agents.codex.main, { difference: [10, 10], g: 10, e: 0, p: 2 / 2 ** 10 });
  assert.deepEqual(verdict(c), ['right', 'not convincing', '']);
  const turned = count(made(o => (o.form === 'E' && (o.agent === 'claude' || o.half === 2) ? 'yes' : 'no')));
  assert.deepEqual(turned.agents.codex.main, { difference: [-10, -10], g: 0, e: 10, p: 2 / 2 ** 10 });
  assert.deepEqual(verdict(turned), ['wrong', 'not convincing', '']);
  const level = count(made(o => { // codex, half 1: five on each form, in different groups
    if (o.agent === 'codex' && o.half === 1) return (o.form === 'G') === (o.nth <= 5) ? 'yes' : 'no';
    return o.form === 'G' ? 'yes' : 'no';
  }));
  assert.deepEqual(level.agents.codex.main, { difference: [10, 10], g: 15, e: 5, p: (2 * (1 + 20 + 190 + 1140 + 4845 + 15504)) / 2 ** 20 });
  assert.deepEqual(verdict(level), ['right', 'not convincing', '']);
});

test('unknown runs, technical or with another model, can leave a verdict open', () => {
  for (const [kind, agent, ends] of [['technical', 'codex', 5], ['technical', 'claude', 5], ['otherYes', 'claude', 6], ['otherNo', 'claude', 5], ['noModel', 'claude', 6]]) {
    const c = count(made(o => (o.form !== 'G' || o.nth > 3 ? 'no' : o.agent === agent && o.group === 13 ? kind : 'yes')));
    assert.deepEqual(c.agents[agent].main, { difference: [5, 6], g: 5, e: 0, p: 0.0625 }, kind);
    assert.deepEqual(c.agents[agent].forms.G, { 1: [3, 7, 0], 2: [2, 7, 1] }, kind);
    assert.equal(c.agents[agent].ends.G.accepted, ends, kind); // the ends show what the record says, unknown or not
    assert.deepEqual(verdict(c), ['undecided', 'undecided', ''], kind);
    assert.deepEqual(verdict(c.strict), ['undecided', 'undecided', ''], kind);
  }
});

test('unknown runs that cannot change a verdict', () => {
  const clear = count(made(o => (o.nth === 1 && o.form === 'G') || (o.nth === 2 && o.form === 'E') ? 'technical' : o.form === 'G' ? 'yes' : 'no'));
  assert.deepEqual(clear.agents.claude.main, { difference: [16, 20], g: 16, e: 0, p: 2 / 2 ** 16 });
  assert.deepEqual(verdict(clear), ['right', 'convincing', 'G']);
  // Claude shows nothing; all runs of Codex failed.
  const half = count(made(o => (o.agent === 'codex' ? 'technical' : 'yes')));
  assert.deepEqual(half.agents.codex.main, { difference: [-20, 20], g: 0, e: 0, p: 1 });
  assert.deepEqual(verdict(half), ['wrong', 'not convincing', '']);
  const nothing = count(made(() => 'technical'));
  assert.deepEqual(verdict(nothing), ['undecided', 'undecided', '']);
});

test('a group with an unknown run counts neither for g nor for e', () => {
  const G = ['technical', 'yes', 'yes', 'no', 'no'];
  const E = ['yes', 'technical', 'no', 'yes', 'yes'];
  const c = count(made(o => ({ G, E }[o.form]?.[o.group - 1] ?? 'no')));
  assert.deepEqual(c.agents.claude.main, { difference: [-2, 0], g: 1, e: 2, p: 1 });
  assert.deepEqual(c.agents.codex.main, c.agents.claude.main);
});

test('"time" and "actions" are "no" first and unknown in the second count', () => {
  for (const kind of ['time', 'actions']) {
    const c = count(made(o => (o.form === 'E' ? kind : 'yes')));
    assert.deepEqual(c.agents.claude.forms.E, { 1: [0, 10, 0], 2: [0, 10, 0] });
    assert.equal(c.agents.claude.ends.E[kind], 20);
    assert.deepEqual([c.agents.claude.ticked.E, c.agents.claude.sent.E], [kind === 'time' ? 0 : 20, 20]);
    assert.deepEqual(verdict(c), ['right', 'convincing', 'G']);
    assert.deepEqual(verdict(c.strict), ['undecided', 'undecided', '']);
  }
});

test('the second comparison takes A in the place of G', () => {
  const c = count(made(o => (o.form === 'A' && o.nth <= 4 ? (o.nth === 1 && o.half === 1 ? 'technical' : 'yes') : o.form === 'E' && o.nth === 10 ? 'yes' : 'no')));
  assert.deepEqual(c.agents.codex.second, { difference: [5, 6], a: 7, e: 2, p: (2 * (1 + 9 + 36)) / 2 ** 9 });
  assert.deepEqual(c.agents.codex.main, { difference: [-2, -2], g: 0, e: 2, p: 0.5 });
});

// ---------- Against a second, slow way, which really lists every way to fill the unknown runs. ----------

// p as the share of all 2^n ways to give n groups to two sides that are at least as uneven as the one seen.
function slowChance(a, b) {
  let row = [1];
  for (let n = 0; n < a + b; n++) row = [...row, 0].map((x, k) => x + (row[k - 1] ?? 0));
  return row.filter((_, k) => Math.abs(a + b - 2 * k) >= Math.abs(a - b)).reduce((s, x) => s + x) / 2 ** (a + b);
}

const unknown = (r, strict) => r.end === 'technical'
  || (r.agent === 'claude' && !(r.models.length === 1 && r.models[0] === 'claude-opus-5-6'))
  || (strict && ['time', 'actions'].includes(r.end));

// Calls `judge` once for every way to fill the unknown ones of these runs.
function everyWay(records, strict, judge) {
  const filled = { claude: { A: [], E: [], G: [] }, codex: { A: [], E: [], G: [] } };
  const open = [];
  for (const r of records) {
    filled[r.agent][r.form][r.group - 1] = r.accepted ? 1 : 0;
    if (unknown(r, strict)) open.push([filled[r.agent][r.form], r.group - 1]);
  }
  for (let way = 0; way < 2 ** open.length; way++) {
    open.forEach(([list, i], bit) => { list[i] = (way >> bit) & 1; });
    judge(filled);
  }
}
const sum = list => list.reduce((s, x) => s + x, 0);

function slowVerdicts(records, strict) {
  const six = new Set();
  const signs = new Set();
  everyWay(records.filter(r => 'GE'.includes(r.form)), strict, filled => {
    const both = [filled.claude, filled.codex].map(({ G, E }) => G.map((x, i) => x - E[i])); // 1, 0 or -1 for each group
    six.add(both.every(d => sum(d) >= 6));
    const halves = both.flatMap(d => [sum(d.slice(0, 10)), sum(d.slice(10))]);
    const chances = both.map(d => slowChance(d.filter(x => x === 1).length, d.filter(x => x === -1).length));
    signs.add(chances.some(p => p >= 0.05) ? '' : halves.every(h => h > 0) ? 'G' : halves.every(h => h < 0) ? 'E' : '');
  });
  const [sign] = signs;
  return {
    guess: six.size === 2 ? 'undecided' : six.has(true) ? 'right' : 'wrong',
    evidence: signs.size > 1 ? 'undecided' : sign ? 'convincing' : 'not convincing',
    direction: signs.size > 1 ? '' : sign,
  };
}

function slowCompare(records, agent, form) {
  const differences = [];
  everyWay(records.filter(r => r.agent === agent && [form, 'E'].includes(r.form)), false, f => differences.push(sum(f[agent][form]) - sum(f[agent].E)));
  const only = { [form]: 0, E: 0 };
  for (let group = 1; group <= 20; group++) {
    const [x, y] = [form, 'E'].map(f => records.find(r => r.agent === agent && r.form === f && r.group === group));
    if (unknown(x) || unknown(y) || x.accepted === y.accepted) continue;
    only[x.accepted ? form : 'E']++;
  }
  return { difference: [Math.min(...differences), Math.max(...differences)], [form === 'G' ? 'g' : 'a']: only[form], e: only.E, p: slowChance(only[form], only.E) };
}

function slowCount(records) {
  const agents = {};
  for (const agent of ['claude', 'codex']) {
    const a = agents[agent] = { forms: {}, ends: {}, ticked: {}, sent: {} };
    for (const form of 'ABCDEFG') {
      a.forms[form] = { 1: [0, 0, 0], 2: [0, 0, 0] };
      a.ends[form] = { accepted: 0, technical: 0, actions: 0, time: 0, finished: 0 };
      a.ticked[form] = a.sent[form] = 0;
    }
    a.main = slowCompare(records, agent, 'G');
    a.second = slowCompare(records, agent, 'A');
  }
  for (const r of records) {
    const a = agents[r.agent];
    a.forms[r.form][r.half][unknown(r) ? 2 : r.accepted ? 0 : 1]++;
    a.ends[r.form][r.end]++;
    if (r.ticked) a.ticked[r.form]++;
    if (r.attempts) a.sent[r.form]++;
  }
  return { agents, ...slowVerdicts(records, false), strict: slowVerdicts(records, true) };
}

test('300 random files of 280 runs give the same object in the slow way', t => {
  let seed = 20261229;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = list => list[Math.floor(random() * list.length)];
  const seen = {};
  for (let i = 0; i < 300; i++) {
    const rate = {};
    const special = {};
    for (const agent of ['claude', 'codex']) for (const form of 'ABCDEFG') {
      rate[agent + form] = agent === 'codex' && random() < 0.7 ? rate[`claude${form}`] : pick([0, 0, 0.1, 0.3, 0.5, 0.7, 0.9, 1, 1]);
      const failures = agent === 'claude' ? ['technical', 'otherYes', 'otherNo', 'noModel'] : ['technical'];
      for (let k = pick([0, 0, 1, 2]); k > 0; k--) special[agent + form + pick(order).group] = pick(failures);
      if (random() < 0.4) special[agent + form + pick(order).group] = pick(['time', 'actions']);
    }
    const records = made(o => special[o.agent + o.form + o.group] ?? (random() < rate[o.agent + o.form] ? 'yes' : pick(['no', 'tickedNo'])));
    const c = count(records);
    assert.deepEqual(c, slowCount(records), `random file ${i}`);
    for (const v of [c, c.strict]) seen[verdict(v).join(' / ')] = (seen[verdict(v).join(' / ')] ?? 0) + 1;
  }
  t.diagnostic(`verdicts met: ${JSON.stringify(seen)}`);
  for (const word of ['right /', 'wrong /', 'undecided /', '/ convincing / G', '/ convincing / E', '/ not convincing /', '/ undecided /']) {
    assert.ok(Object.keys(seen).some(key => key.includes(word)), `never met: ${word}`);
  }
});

test('p for every g and e up to twenty groups', () => {
  const pairs = [];
  for (let g = 0; g <= 20; g++) for (let e = 0; g + e <= 20; e++) pairs.push([g, e]);
  while (pairs.length) {
    const now = { claude: pairs.pop(), codex: pairs.pop() ?? [0, 0] };
    const c = count(made(({ agent, form, group }) => {
      const [g, e] = now[agent];
      return (form === 'G' && group <= g) || (form === 'E' && group > g && group <= g + e) ? 'yes' : 'no';
    }));
    for (const agent in now) {
      const [g, e] = now[agent];
      assert.deepEqual(c.agents[agent].main, { difference: [g - e, g - e], g, e, p: slowChance(g, e) });
    }
  }
});

// ---------- Wrong inputs, and inputs that only look odd. ----------

const good = () => made(o => (o.form === 'E' ? 'no' : 'yes'));
const at = (agent, form) => order.findIndex(o => o.agent === agent && o.form === form);
const change = (i, fields) => records => { Object.assign(records[i], fields); return records; };
const drop = (i, field) => records => { delete records[i][field]; return records; };

test('wrong inputs: one line on stderr, exit code 2, no count', () => {
  const swap = (i, j) => records => { [records[i], records[j]] = [records[j], records[i]]; return records; };
  const wrong = {
    '279 lines': r => r.slice(1),
    'the last line is missing': r => r.slice(0, 279),
    '281 lines': r => [...r, r[279]],
    'only the first half': r => r.slice(0, 140),
    'an empty line more': r => [...r.slice(0, 9), '', ...r.slice(9)],
    'an empty line instead of a run': r => [...r.slice(0, 9), '', ...r.slice(10)],
    'two lines exchanged': swap(3, 4),
    'two groups exchanged': r => [...r.slice(14, 28), ...r.slice(0, 14), ...r.slice(28)],
    'another form': change(5, { form: good()[5].form === 'A' ? 'B' : 'A' }),
    'another agent': change(5, { agent: good()[5].agent === 'claude' ? 'codex' : 'claude' }),
    'another half': change(5, { half: 2 }),
    'accepted, but the end is another': change(at('codex', 'E'), { accepted: true }),
    'not accepted, but the end says so': change(at('codex', 'G'), { accepted: false }),
    'not JSON': r => ['{"run":1,', ...r.slice(1)],
    'null': r => ['null', ...r.slice(1)],
    'a list': r => ['[]', ...r.slice(1)],
    'no models for claude': drop(at('claude', 'G'), 'models'),
  };
  for (const field of ['run', 'half', 'group', 'place', 'agent', 'form', 'end', 'accepted', 'ticked', 'attempts']) wrong[`no ${field}`] = drop(at('codex', 'B'), field);
  const check = ({ status, stdout, stderr }, name) => {
    assert.equal(status, 2, name);
    assert.equal(stdout, '', name);
    assert.match(stderr, /^(?!note:)[^\n]+\n$/, name);
  };
  for (const name in wrong) check(give(wrong[name](good())), name);
  check(give([], ''), 'an empty file');
  check(run(here('no-such-file.jsonl')), 'no such file');
  check(run(), 'no file name');
});

test('what only looks odd: one line that begins with "note:", the same count, exit code 0', () => {
  const right = count(good());
  const G = at('claude', 'G');
  const E = at('codex', 'E');
  const odd = {
    'a strange date': change(G, { day: '29 December' }),
    'no date': drop(G, 'day'),
    'thirteen looks': change(G, { looks: 13 }),
    'twelve looks and clicks, but "finished"': change(E, { looks: 12 }),
    'no look at all': change(E, { looks: 0, actions: [] }),
    'looks as a word': change(G, { looks: 'one' }),
    'seconds that go back': change(G, { actions: [[4, 'look'], [2, 'box ticked'], [2, 'click', 1, 1], [3, 'join, box ticked'], [3, 'accepted'], [3, 'click', 1, 1]] }),
    'seconds without a number': change(E, { actions: [[null, 'look']] }),
    'a click without its picture': change(E, { clicks: 1 }),
    'no actions': drop(G, 'actions'),
    'actions that are no lists': change(G, { actions: [null, 5, 'look', {}] }),
    'an unusual reason': change(E, { why: 'line one\nline two' }),
    'no reason': drop(E, 'why'),
    'finished without words': change(E, { words: '' }),
    'words that are no SHA-256': change(G, { words: 'I am done.\n' }),
    'a model named for codex': change(E, { models: ['gpt-6.3-astra'] }),
    'no models for codex': drop(E, 'models'),
    'null as the date in every line': r => r.map(x => ({ ...x, day: null })),
  };
  for (const name in odd) {
    const { status, stdout, stderr } = give(odd[name](good()));
    assert.equal(status, 0, name);
    assert.deepEqual(JSON.parse(stdout), right, name);
    assert.match(stderr, /^note:[^\n]+\n$/, name);
  }
  // A sixth word as the end: not technical and not accepted, so it is a no [19], and it stands in none of the five ends.
  const { status, stdout, stderr } = give(change(E, { end: 'asleep' })(good()));
  assert.equal(status, 0);
  assert.match(stderr, /^note:[^\n]+\n$/);
  assert.deepEqual(JSON.parse(stdout).agents.codex.forms, right.agents.codex.forms);
  assert.equal(JSON.parse(stdout).agents.codex.ends.E.finished, 19);
});

test('the last line may stand without a line break', () => {
  const { status, stdout } = give(good(), '');
  assert.equal(status, 0);
  assert.deepEqual(JSON.parse(stdout), count(good()));
});
