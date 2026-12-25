// Tests for scripts/check-proposals.mjs (registry rules REG-06, REG-12, REG-13, REG-14). Run: node --test test/check-proposals.test.mjs
// Two halves, both required. "Passes" are the shapes an admissible v1 method takes and must stay clean;
// "rejected" are the ways a proposal could widen the participation.reply.v1 evidence scope and must
// fail with the field named. Negative cases are written as whole proposal folders in a temp dir, so
// the test covers the same path the gate runs, not only the pure functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkProposalDir, checkProse, checkDeclared, checkFixture, checkAll, claimsNamed, isMethodType, dataUsedOk, mediaKind, REPO_ROOT, MEASUREMENT_CEILING } from '../scripts/check-proposals.mjs';

const header = (claim = 'participation.reply.v1', type = 'method', data = 'made up') => `# Proposal · x

| Field | Value |
|---|---|
| Slug | \`x\` |
| Type | ${type} |
| Claim addressed | \`${claim}\` |
${data === null ? '' : `| Data used | ${data} |\n`}`;
const GOOD_INPUTS = `## Inputs

From the app: rule version string, \`first_input_to_submit_ms\`, \`ack_to_submit_ms\`, \`edit_sessions\`, \`rule_ack\`. The fixture also carries \`focus_ms\`, fixture-only.
`;
const GOOD_METHOD = `## Method

1. The app records two durations and one count. No text, keystrokes, cursor positions or device identifiers leave the device.
`;
const GOOD_CASE = { id: 's01', group: 'typist', label: 'human', first_input_to_submit_ms: 5200, ack_to_submit_ms: 800, edit_sessions: 2, rule_ack: true, focus_ms: 4100 };

function folder({ claim, type, data, inputs = GOOD_INPUTS, method = GOOD_METHOD, cases = [GOOD_CASE], extraMd, files = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rpo-reg06-'));
  const slug = path.join(dir, 'proposals', 'x');
  fs.mkdirSync(path.join(slug, 'fixtures'), { recursive: true });
  fs.writeFileSync(path.join(slug, 'PROPOSAL.md'), header(claim, type, data) + '\n## Claim\n\nOne reply.\n\n' + method + '\n' + inputs);
  fs.writeFileSync(path.join(slug, 'fixtures', 'cases.json'), JSON.stringify({ note: 'synthetic', cases }));
  if (extraMd) fs.writeFileSync(path.join(slug, extraMd.name), extraMd.text);
  for (const [name, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(slug, name)), { recursive: true }); fs.writeFileSync(path.join(slug, name), body); }
  return { dir, slug };
}
const hits = (opts) => { const { dir, slug } = folder(opts); return checkProposalDir(slug, dir); };
const texts = (h) => h.map((x) => x.text);

test('the repository\'s own proposals pass (the gate must be green on main)', () => {
  const { hits: h } = checkAll(REPO_ROOT);
  assert.deepEqual(h, []);
});

test('passes: an admissible v1 method with four measurements, a fixture-only field, and a denial written before the terms', () => {
  assert.deepEqual(hits(), []);
});

test('rejected: a declared input that is a per-key timing is named', () => {
  const h = hits({ inputs: GOOD_INPUTS.replace('`focus_ms`', '`inter_key_intervals_ms`') });
  assert.ok(texts(h).includes('inter_key_intervals_ms'), JSON.stringify(h));
  assert.match(h.find((x) => x.text === 'inter_key_intervals_ms').message, /per-key, per-character or per-event timing/);
});

test('rejected: declared inputs of each forbidden kind, each named', () => {
  for (const [name, kind] of [
    ['keystroke_dwell_ms', /timing/], ['pointer_trace', /pointer, cursor, scroll or touch/], ['accelerometer_xyz', /sensor/],
    ['reply_text', /text/], ['device_fingerprint', /identifier/], ['previous_action_ms', /another action, app or person/],
  ]) {
    const h = hits({ inputs: GOOD_INPUTS.replace('`focus_ms`', '`' + name + '`') });
    const hit = h.find((x) => x.text === name);
    assert.ok(hit, `expected ${name} named: ${JSON.stringify(h)}`);
    assert.match(hit.message, kind);
  }
});

test('rejected: a fixture key the proposal never declared, and a declared fixture-only field counts against the ceiling', () => {
  const undeclared = hits({ cases: [{ ...GOOD_CASE, keystroke_timings_ms: 42 }] });
  assert.ok(undeclared.some((x) => x.text === 'keystroke_timings_ms' && /timing/.test(x.message)), JSON.stringify(undeclared));
  const plain = hits({ cases: [{ ...GOOD_CASE, pause_count: 3 }] });
  assert.ok(plain.some((x) => x.text === 'pause_count' && /not declared/.test(x.message)), JSON.stringify(plain));
  // six declared measurements (the fixture-only one included) is one over the ceiling
  const six = GOOD_INPUTS.replace('fixture-only.', 'fixture-only, with `pause_count` and `paste_events`.');
  const over = hits({ inputs: six, cases: [{ ...GOOD_CASE, pause_count: 3, paste_events: 1 }] });
  const ceiling = over.find((x) => /ceiling is 5/.test(x.message));
  assert.ok(ceiling, JSON.stringify(over));
  assert.equal(MEASUREMENT_CEILING, 5);
  assert.match(ceiling.message, /6 measurements/);
  // the acknowledgement and the rule version are not measurements
  const withRule = GOOD_INPUTS.replace('fixture-only.', 'fixture-only, with `rule_version` and `threshold_set_id`.');
  assert.deepEqual(hits({ inputs: withRule }), []);
});

test('rejected: a fixture value that is a list of numbers is a per-event series whatever it is called', () => {
  const h = hits({ inputs: GOOD_INPUTS.replace('`focus_ms`', '`pace`'), cases: [{ ...GOOD_CASE, pace: [120, 95, 140, 88] }] });
  assert.ok(h.some((x) => x.text === 'pace' && /series/.test(x.message)), JSON.stringify(h));
});

test('rejected: § Method or § Inputs prose that names a forbidden kind without denying it first', () => {
  const m = hits({ method: '## Method\n\n1. The app measures the dwell time of each key and sends the keystroke dynamics vector.\n' });
  assert.ok(m.some((x) => /§ Method/.test(x.message) && /dwell time/i.test(x.text)), JSON.stringify(m));
  const late = hits({ method: '## Method\n\n1. The app records keystroke timings, not the text.\n' });
  assert.ok(late.some((x) => /§ Method/.test(x.message)), 'a denial after the term does not lift it: ' + JSON.stringify(late));
  const i = hits({ inputs: GOOD_INPUTS + '\nFrom the device: the user agent and a canvas fingerprint, for replay protection.\n' });
  assert.ok(i.some((x) => /§ Inputs/.test(x.message) && /user agent/i.test(x.text)), JSON.stringify(i));
});

test('passes: prose that denies the kind before naming it', () => {
  assert.deepEqual(checkProse('## Method\n\nNo text, keystrokes, cursor positions or device identifiers leave the device. The rule does not read the pointer. Nothing from a previous action is kept.\n'), []);
  assert.deepEqual(checkProse('## Inputs\n\nPer-key timings are excluded; cursor traces are never collected.\n').length, 2, 'a denial after the term is not a denial');
});

const KEYS = GOOD_INPUTS.replace('`focus_ms`', '`inter_key_intervals_ms`');
const KEY_CASE = [{ ...GOOD_CASE, focus_ms: undefined, inter_key_intervals_ms: [120, 95, 140] }];
const KEY_METHOD = '## Method\n\nThe app records keystroke timings.\n';
const keyed = (over) => hits({ inputs: KEYS, method: KEY_METHOD, cases: KEY_CASE, ...over });
const rules = (h) => [...new Set(h.map((x) => x.rule || 'REG-06'))];

test('limits: a method or revision that names did-this, alone or with others, and an unreadable type, are held to them', () => {
  for (const type of ['method', 'revision', 'Method (new)', 'benchmark · method', '', 'study']) {
    const h = keyed({ claim: 'did-this', type });
    assert.ok(h.some((x) => x.text === 'inter_key_intervals_ms' && /timing/.test(x.message)), type + JSON.stringify(h));
    assert.ok(h.some((x) => /§ Method/.test(x.message)), type);
  }
  assert.ok(keyed({ claim: 'here-now` and `did-this' }).length > 0);
  assert.deepEqual(hits({ claim: 'did-this' }), [], 'a did-this method inside the limits passes');
  const many = GOOD_INPUTS.replace('fixture-only.', 'fixture-only, with `pause_count` and `paste_events`.');
  assert.ok(hits({ claim: 'did-this', inputs: many }).some((x) => /ceiling is 5/.test(x.message)));
  assert.deepEqual(hits({ claim: 'here-now', inputs: many }), []);
});

test('limits: none for a benchmark, critique or replication for a question, or for a here-now or one-each method', () => {
  for (const claim of ['here-now', 'one-each', 'did-this']) for (const type of ['benchmark', 'critique', 'replication (reproduction of a method)']) assert.deepEqual(keyed({ claim, type }), [], claim + type);
  for (const claim of ['here-now', 'one-each', 'here-now` · `one-each']) assert.deepEqual(keyed({ claim, type: 'method' }), [], claim);
  for (const type of ['benchmark', 'critique', 'method']) assert.ok(keyed({ claim: 'participation.reply.v1', type }).length > 0, 'v1 is held whatever its type');
});

test('limits: a critique beside a did-this method may use a field the method may not, and it lends the method nothing', () => {
  const extraMd = { name: 'CRITIQUE-y.md', text: header('did-this', 'critique') + '\n## Inputs\n\n`key_hold_ms`\n' };
  const cases = [{ ...GOOD_CASE, key_hold_ms: 80 }];
  assert.deepEqual(hits({ claim: 'did-this', extraMd, cases }), []);
  assert.ok(hits({ claim: 'did-this', cases }).some((x) => x.text === 'key_hold_ms'));
  assert.ok(hits({ claim: 'did-this', extraMd, cases, inputs: GOOD_INPUTS.replace('`focus_ms`', '`focus_ms` and `key_hold_ms`') }).some((x) => x.text === 'key_hold_ms'), 'the method declares it too');
  assert.ok(hits({ extraMd, cases }).some((x) => x.text === 'key_hold_ms'), 'a v1 folder stays as it was');
});

test('REG-12: a claim that is none of the four is refused, on every entry; each of the four passes', () => {
  for (const claim of ['here-now', 'one-each', 'did-this', 'participation.reply.v1']) assert.deepEqual(hits({ claim }), [], claim);
  for (const claim of ['participation.reply.v2-proposed', 'participation.reply.v10', 'none', 'here-nowhere', '']) assert.deepEqual(rules(hits({ claim, type: 'benchmark' })), ['REG-12'], claim);
  const crit = { name: 'CRITIQUE-y.md', text: '# Critique\n\n| Type | critique |\n| Data used | none |\n' };
  assert.deepEqual(hits({ extraMd: crit }).map((x) => [x.rule, x.file, x.text]), [['REG-12', 'proposals/x/CRITIQUE-y.md', 'no such row']]);
  assert.deepEqual(claimsNamed('`here-now` · `did-this`, or `participation.reply.v1` (paused)'), ['here-now', 'did-this', 'participation.reply.v1']);
  assert.equal(isMethodType('replication (reproduction of a method)'), false);
});

test('REG-13: data used is made up or none; missing, unfilled or anything else is refused', () => {
  for (const data of ['made up', 'Made-up.', '`none`']) assert.deepEqual(hits({ data }), [], data);
  for (const data of [null, '', 'made up · none', 'made up, and ten volunteers', 'real, with consent', 'public data set']) assert.deepEqual(rules(hits({ data })), ['REG-13'], String(data));
  assert.equal(dataUsedOk('none of your business'), false);
});

test('REG-13: only the three documents that predate the row are exempt; a new one in the same folder is not', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rpo-reg13-'));
  const slug = path.join(dir, 'proposals', 'composed-reply-attestation');
  fs.mkdirSync(slug, { recursive: true });
  fs.writeFileSync(path.join(slug, 'PROPOSAL.md'), header('participation.reply.v1', 'method', null) + '\n' + GOOD_INPUTS);
  assert.deepEqual(checkProposalDir(slug, dir), []);
  fs.writeFileSync(path.join(slug, 'CRITIQUE-new.md'), header('participation.reply.v1', 'critique', null));
  assert.deepEqual(checkProposalDir(slug, dir).map((x) => [x.rule, x.file]), [['REG-13', 'proposals/composed-reply-attestation/CRITIQUE-new.md']]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('REG-14: an image, sound, video or archive is refused for any question or type, by name, by content or embedded', () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  const cases = { 'a.png': 'x', 'deep/er/voice.WAV': 'x', 'clip.mp4': 'x', 'all.zip': 'x', 'fixtures/face.dat': png, 'notes.txt': Buffer.from('504b0304aaaa', 'hex'), 'pic': '<svg xmlns="x"></svg>', 'page.md': 'see data:image/png;base64,iVBORw0KGgo=' };
  for (const [name, body] of Object.entries(cases)) for (const [claim, type] of [['here-now', 'benchmark'], ['participation.reply.v1', 'method']]) {
    const h = hits({ claim, type, files: { [name]: body } });
    assert.deepEqual(h.map((x) => [x.rule, x.text]), [['REG-14', path.basename(name)]], name + JSON.stringify(h));
  }
  assert.deepEqual(hits({ files: { 'fixtures/run.mjs': 'export const image = 1;', 'receipts/r.json': '{"a":1}', 'NOTES.md': 'BM is a word. ID cards, a PK value, RIFF.' } }), []);
  assert.equal(mediaKind('x', Buffer.from('BMW is a car')), null);
  const { dir, slug } = folder({ files: { 'a.png': png } });
  fs.rmSync(path.join(slug, 'PROPOSAL.md'));
  fs.writeFileSync(path.join(dir, 'proposals', 'loose.jpg'), 'x');
  assert.deepEqual(checkAll(dir).hits.map((x) => x.text).sort(), ['a.png', 'loose.jpg'], 'also without a PROPOSAL.md, and beside the folders');
});

test('REG-06: an undeclared fixture field is refused for every question and type, wherever the fixture hides it', () => {
  for (const claim of ['here-now', 'one-each', 'did-this']) for (const type of ['method', 'benchmark']) {
    assert.deepEqual(hits({ claim, type }), []);
    const h = hits({ claim, type, cases: [{ ...GOOD_CASE, pause_count: 3 }] });
    assert.deepEqual(h.map((x) => x.text), ['pause_count'], claim + type);
  }
  const b = (files) => texts(hits({ claim: 'here-now', type: 'benchmark', files }));
  assert.deepEqual(b({ 'fixtures/sub/more.json': '{"cases":[{"id":"1","hidden":1}]}' }), ['hidden']);
  assert.deepEqual(b({ 'fixtures/n.json': '{"cases":[{"id":"1","focus_ms":{"hidden":1}}]}' }), ['hidden']);
  assert.deepEqual(b({ 'fixtures/t.json': '{"cases":[],"extra":[{"hidden":1}],"loose":2}' }), ['hidden', 'loose']);
  assert.deepEqual(b({ 'fixtures/l.json': '{"cases":[[1,2,3]]}' }), ['(a list without a name)']);
  assert.deepEqual(b({ 'fixtures/r.csv': 'id,focus_ms,hidden\n1,2,3\n' }), ['hidden']);
  assert.deepEqual(b({ 'fixtures/r.jsonl': '{"id":"1"}\n{"hidden":1}\n' }), ['hidden']);
  assert.deepEqual(b({ 'data/d.json': '[{"hidden":1}]', 'run.json': '{"runs":[{"fixtures":["data/d.json"]}]}' }), ['hidden']);
  assert.deepEqual(b({ 'fixtures/ok.json': '{"note":"x","cases":[{"id":"1","focus_ms":4}]}', 'fixtures/ok.csv': 'id,focus_ms\n1,2\n' }), []);
});

test('a critique or reproduction beside the proposal may declare an extra fixture field, and a forbidden one is still named', () => {
  const crit = (name) => ({ name: 'CRITIQUE-y.md', text: '# Critique\n\n| Type | critique |\n| Claim addressed | `participation.reply.v1` |\n| Data used | made up |\n\n## Method\n\nEach case carries a `' + name + '` field.\n' });
  assert.deepEqual(hits({ extraMd: crit('why'), cases: [{ ...GOOD_CASE, why: 'drafts in a notes app' }] }), []);
  const h = hits({ extraMd: crit('mouse_path'), cases: [{ ...GOOD_CASE, mouse_path: 7 }] });
  assert.ok(h.some((x) => x.text === 'mouse_path'), JSON.stringify(h));
});

test('pure halves: checkDeclared and checkFixture agree with the folder run', () => {
  const d = checkDeclared(header() + GOOD_INPUTS);
  assert.deepEqual([...d.declared].sort(), ['ack_to_submit_ms', 'edit_sessions', 'first_input_to_submit_ms', 'focus_ms', 'rule_ack']);
  assert.deepEqual(d.hits, []);
  assert.deepEqual(checkFixture({ cases: [GOOD_CASE] }, d.declared), []);
  assert.equal(checkFixture({ cases: [{ ...GOOD_CASE, scroll_depth: 3 }] }, d.declared)[0].text, 'scroll_depth');
});

test('command line: a widened proposal folder exits 1 and prints the field; the repository exits 0', async () => {
  const { spawnSync } = await import('node:child_process');
  const { dir, slug } = folder({ inputs: GOOD_INPUTS.replace('`focus_ms`', '`inter_key_intervals_ms`') });
  const bad = spawnSync(process.execPath, [path.join(REPO_ROOT, 'scripts/check-proposals.mjs'), slug], { encoding: 'utf8' });
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  assert.match(bad.stdout, /REG-06 .*«inter_key_intervals_ms»/);
  assert.match(bad.stdout, /new claim version/);
  const good = spawnSync(process.execPath, [path.join(REPO_ROOT, 'scripts/check-proposals.mjs')], { encoding: 'utf8' });
  assert.equal(good.status, 0, good.stdout + good.stderr);
  fs.rmSync(dir, { recursive: true, force: true });
});
