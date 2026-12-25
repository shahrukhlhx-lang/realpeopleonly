// Tests for scripts/check-proposals.mjs (registry rule REG-06). Run: node --test test/check-proposals.test.mjs
// Two halves, both required. "Passes" are the shapes an admissible v1 method takes and must stay clean;
// "rejected" are the ways a proposal could widen the participation.reply.v1 evidence scope and must
// fail with the field named. Negative cases are written as whole proposal folders in a temp dir, so
// the test covers the same path the gate runs, not only the pure functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkProposalDir, checkProse, checkDeclared, checkFixture, checkAll, REPO_ROOT, MEASUREMENT_CEILING } from '../scripts/check-proposals.mjs';

const header = (claim = 'participation.reply.v1', type = 'method') => `# Proposal · x

| Field | Value |
|---|---|
| Slug | \`x\` |
| Type | ${type} |
| Claim addressed | \`${claim}\` |
`;
const GOOD_INPUTS = `## Inputs

From the app: rule version string, \`first_input_to_submit_ms\`, \`ack_to_submit_ms\`, \`edit_sessions\`, \`rule_ack\`. The fixture also carries \`focus_ms\`, fixture-only.
`;
const GOOD_METHOD = `## Method

1. The app records two durations and one count. No text, keystrokes, cursor positions or device identifiers leave the device.
`;
const GOOD_CASE = { id: 's01', group: 'typist', label: 'human', first_input_to_submit_ms: 5200, ack_to_submit_ms: 800, edit_sessions: 2, rule_ack: true, focus_ms: 4100 };

function folder({ claim, type, inputs = GOOD_INPUTS, method = GOOD_METHOD, cases = [GOOD_CASE], extraMd } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rpo-reg06-'));
  const slug = path.join(dir, 'proposals', 'x');
  fs.mkdirSync(path.join(slug, 'fixtures'), { recursive: true });
  fs.writeFileSync(path.join(slug, 'PROPOSAL.md'), header(claim, type) + '\n## Claim\n\nOne reply.\n\n' + method + '\n' + inputs);
  fs.writeFileSync(path.join(slug, 'fixtures', 'cases.json'), JSON.stringify({ note: 'synthetic', cases }));
  if (extraMd) fs.writeFileSync(path.join(slug, extraMd.name), extraMd.text);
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

test('steps aside: a proposal addressed to another claim version is not checked by REG-06', () => {
  const h = hits({ claim: 'participation.reply.v2-proposed', inputs: GOOD_INPUTS.replace('`focus_ms`', '`inter_key_intervals_ms`') });
  assert.deepEqual(h, []);
});

test('a critique or reproduction beside the proposal may declare an extra fixture field, and a forbidden one is still named', () => {
  const crit = (name) => ({ name: 'CRITIQUE-y.md', text: '# Critique\n\n| Type | critique |\n| Claim addressed | `participation.reply.v1` |\n\n## Method\n\nEach case carries a `' + name + '` field.\n' });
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
