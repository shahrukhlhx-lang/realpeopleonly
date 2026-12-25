// Tests for scripts/check-evidence.mjs (REG-07 evidence level, REG-08 lineage, REG-09 results outrank prose).
// Run: node --test test/check-evidence.test.mjs
// Every refusal has a negative case written as a whole proposal folder in a temp repo root, so the test
// covers the path the gate runs. Passes are the shapes an honest document takes and must stay clean.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkProposalDir, checkDecisionLog, checkAll, hasReceiptTable, hasAssumptions, normaliseOperator, LADDER, REPO_ROOT } from '../scripts/check-evidence.mjs';

const RECEIPT = '## Results\n\n| Fixture | False acceptance | False rejection |\n|---|---|---|\n| `cases.json` | 1/4 | 1/10 |\n';
const ASSUMPTIONS = '## Assumptions\n\n- The displayed rule is the one the person acknowledged.\n- Clocks on the device are monotonic within an action.\n';
const RUNNER = 'export function decide() { return "supported"; }\n';
const CASES = JSON.stringify({ note: 'synthetic', cases: [{ id: 's01', group: 'typist', label: 'human', first_input_to_submit_ms: 5200 }] });

function doc({ title = 'Proposal · x', type = 'method', level = 'implementation', parent = 'none', operator = 'Ada Example', affiliations = 'none', body = '' } = {}) {
  return `# ${title}

| Field | Value |
|---|---|
| Slug | \`x\` |
| Type | ${type} |
| Parent revision | ${parent} |
| Evidence level | ${level} |
| Operator | ${operator} |
| Declared affiliations | ${affiliations} |
| Claim addressed | \`participation.reply.v1\` |

## Claim

One reply.

## Method

The app records two durations. No text leaves the device.

## Inputs

\`first_input_to_submit_ms\`, \`rule_ack\`.

${body}`;
}

// A temp repo root with proposals/x/ (and optional siblings, runner, fixtures, a second folder, a decision log).
function repo({ proposal = doc(), siblings = {}, runner = true, fixtures = true, frozen = true, otherFolder = false, log = null } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rpo-evidence-'));
  const slug = path.join(root, 'proposals', 'x');
  fs.mkdirSync(path.join(slug, 'fixtures'), { recursive: true });
  fs.writeFileSync(path.join(slug, 'PROPOSAL.md'), proposal);
  if (runner) fs.writeFileSync(path.join(slug, 'fixtures', 'run.mjs'), RUNNER);
  if (fixtures) fs.writeFileSync(path.join(slug, 'fixtures', 'cases.json'), CASES);
  if (frozen !== null) { fs.mkdirSync(path.join(slug, 'receipts')); fs.writeFileSync(path.join(slug, 'receipts', 'r0.receipt.json'), JSON.stringify({ suite: frozen ? { id: 'public', version: '1.0', frozen: true } : { id: 'proposal-fixtures', version: null, frozen: false } })); }
  for (const [name, text] of Object.entries(siblings)) fs.writeFileSync(path.join(slug, name), text);
  if (otherFolder) { fs.mkdirSync(path.join(root, 'proposals', 'y')); fs.writeFileSync(path.join(root, 'proposals', 'y', 'PROPOSAL.md'), doc({ title: 'Proposal · y', level: 'opinion' }).replace('`x`', '`y`')); }
  if (log != null) { fs.mkdirSync(path.join(root, 'brief')); fs.writeFileSync(path.join(root, 'brief', 'decision-log.md'), '# Decision log\n\n| Date | Decision | Reason | Decided by |\n|---|---|---|---|\n' + log); }
  return { root, slug };
}
const hits = (opts) => { const { root, slug } = repo(opts); return checkProposalDir(slug, root); };
const rules = (h) => h.map((x) => x.rule + ' ' + x.message);

test('the repository\'s own proposals and decision log pass (the gate must be green on main)', () => {
  const { hits: h } = checkAll(REPO_ROOT);
  assert.deepEqual(h, []);
});

test('passes: a method declaring implementation with a runner, parent none', () => {
  assert.deepEqual(hits(), []);
});

test('passes: every rung a folder can support, with what it needs present', () => {
  assert.deepEqual(hits({ proposal: doc({ level: 'opinion' }), runner: false, fixtures: false }), []);
  assert.deepEqual(hits({ proposal: doc({ level: 'consensus' }), runner: false, fixtures: false }), []);
  assert.deepEqual(hits({ proposal: doc({ level: 'argument-with-assumptions', body: ASSUMPTIONS }), runner: false, fixtures: false }), []);
  assert.deepEqual(hits({ proposal: doc({ level: 'controlled-result', body: RECEIPT }) }), []);
  assert.deepEqual(hits({ proposal: doc({ level: 'proof', body: ASSUMPTIONS }), runner: false, fixtures: false }), []);
  // a document may declare a lower rung than it could support
  assert.deepEqual(hits({ proposal: doc({ level: 'opinion', body: RECEIPT }) }), []);
});

test('passes: an independent reproduction by another operator, beside its parent, with fixtures and a receipt', () => {
  const rep = doc({ title: 'Reproduction · x · by someone', type: 'replication', level: 'independent-reproduction', parent: '`proposals/x` at commit `abc1234`', operator: 'Grace Other (operator 2)', body: '## Result\n\n**Reproduced.**\n\n| Case | Decision |\n|---|---|\n| s01 | supported |\n' });
  assert.deepEqual(hits({ siblings: { 'REPRODUCTION-someone.md': rep } }), []);
});

// ---- REG-07 refusals ----

test('REG-07 rejected: no Evidence level row', () => {
  const h = hits({ proposal: doc().replace(/^\| Evidence level .*\n/m, '') });
  assert.ok(rules(h).some((r) => /REG-07 no Evidence level row/.test(r)), JSON.stringify(h));
});

test('REG-07 rejected: a word that is not a rung', () => {
  const h = hits({ proposal: doc({ level: 'very high' }) });
  const hit = h.find((x) => x.rule === 'REG-07');
  assert.ok(hit, JSON.stringify(h));
  assert.match(hit.message, /"very" is not a rung of the ladder/);
  assert.equal(LADDER.length, 8);
});

test('REG-07 rejected: controlled-result without fixtures, and without a receipt table', () => {
  const noFixtures = hits({ proposal: doc({ level: 'controlled-result', body: RECEIPT }), fixtures: false });
  assert.ok(rules(noFixtures).some((r) => /controlled-result but the folder has no fixtures/.test(r)), JSON.stringify(noFixtures));
  const noReceipt = hits({ proposal: doc({ level: 'controlled-result', body: '## Results\n\nFalse acceptance was 1/4 and false rejection 1/10 in prose.\n' }) });
  assert.ok(rules(noReceipt).some((r) => /controlled-result but the document has no receipt/.test(r)), 'figures in prose are not a receipt: ' + JSON.stringify(noReceipt));
  const wrongSection = hits({ proposal: doc({ level: 'controlled-result', body: '## Test plan\n\n| a | b |\n|---|---|\n| 1 | 2 |\n' }) });
  assert.ok(rules(wrongSection).some((r) => /no receipt/.test(r)), 'a table under § Test plan is a plan, not a receipt');
});

test('REG-07 rejected: controlled-result and independent-reproduction on a folder\'s own fixtures (brief 0.5)', () => {
  const own = /no receipts\/\*\.receipt\.json from a run against a named, frozen version of the public suite/;
  for (const frozen of [false, null]) {
    assert.ok(rules(hits({ proposal: doc({ level: 'controlled-result', body: RECEIPT }), frozen })).some((r) => own.test(r)));
    const rep = doc({ title: 'Reproduction', type: 'replication', level: 'independent-reproduction', parent: '`proposals/x`', operator: 'Grace Other', body: RECEIPT });
    assert.ok(rules(hits({ siblings: { 'REPRODUCTION-g.md': rep }, frozen })).some((r) => own.test(r)), 'another operator does not make it a controlled result');
  }
  assert.deepEqual(hits({ proposal: doc({ level: 'implementation', body: RECEIPT }), frozen: false }), []);
});

test('REG-07 rejected: independent-reproduction whose Operator is the parent proposal\'s Operator', () => {
  const rep = doc({ title: 'Reproduction', type: 'replication', level: 'independent-reproduction', parent: '`proposals/x`', operator: 'Ada Example (operator 1, the repository owner, named)', body: RECEIPT });
  const h = hits({ siblings: { 'REPRODUCTION-same.md': rep } });
  const hit = h.find((x) => /is the parent proposal's Operator/.test(x.message));
  assert.ok(hit, JSON.stringify(h));
  assert.match(hit.message, /"ada example"/);
  assert.match(hit.message, /Declare a lower rung/);
  assert.equal(normaliseOperator('**Shahrukh Amir** (operator 1, named)'), 'shahrukh amir');
});

test('REG-07 rejected: independent-reproduction that says "Not independent" of itself', () => {
  const rep = doc({ title: 'Reproduction', type: 'replication', level: 'independent-reproduction', parent: '`proposals/x`', operator: 'Grace Other', affiliations: '**Not independent.** Same team as the author.', body: RECEIPT });
  const h = hits({ siblings: { 'REPRODUCTION-g.md': rep } });
  assert.ok(rules(h).some((r) => /says "not independent"/.test(r)), JSON.stringify(h));
});

test('REG-07 rejected: independent-reproduction declared by a PROPOSAL.md or a critique', () => {
  const p = hits({ proposal: doc({ level: 'independent-reproduction', body: RECEIPT }) });
  assert.ok(rules(p).some((r) => /only a reproduction .* can be one; a proposal is not/.test(r)), JSON.stringify(p));
  const crit = doc({ title: 'Critique', type: 'critique', level: 'independent-reproduction', parent: '`proposals/x`', operator: 'Grace Other', body: RECEIPT });
  const c = hits({ siblings: { 'CRITIQUE-g.md': crit } });
  assert.ok(rules(c).some((r) => /a critique is not/.test(r)), JSON.stringify(c));
});

test('REG-07 rejected: proof, and argument-with-assumptions, without a § Assumptions list', () => {
  const proof = hits({ proposal: doc({ level: 'proof', body: '## Assumptions\n\nWe assume the usual things.\n' }) });
  assert.ok(rules(proof).some((r) => /proof but has no § Assumptions section with at least one listed assumption/.test(r)), 'prose under the heading is not a list: ' + JSON.stringify(proof));
  const arg = hits({ proposal: doc({ level: 'argument-with-assumptions' }) });
  assert.ok(rules(arg).some((r) => /argument-with-assumptions but has no § Assumptions/.test(r)), JSON.stringify(arg));
  assert.equal(hasAssumptions(ASSUMPTIONS), true);
});

test('REG-07 rejected: implementation with no executable file in the folder', () => {
  const h = hits({ runner: false });
  assert.ok(rules(h).some((r) => /implementation but the folder holds no executable file/.test(r)), JSON.stringify(h));
});

test('REG-07 rejected: real-world in a proposal folder', () => {
  const h = hits({ proposal: doc({ level: 'real-world', body: RECEIPT }) });
  assert.ok(rules(h).some((r) => /real-world validation is a release receipt/.test(r)), JSON.stringify(h));
});

// ---- REG-08 refusals ----

test('REG-08 rejected: no Parent row; a Parent that is neither none nor a folder', () => {
  const none = hits({ proposal: doc().replace(/^\| Parent revision .*\n/m, '') });
  assert.ok(rules(none).some((r) => /REG-08 no Parent row/.test(r)), JSON.stringify(none));
  const words = hits({ proposal: doc({ parent: 'the earlier idea we discussed' }) });
  assert.ok(rules(words).some((r) => /names neither `none` nor `proposals\/<slug>`/.test(r)), JSON.stringify(words));
});

test('REG-08 rejected: a Parent folder that does not exist in the repository', () => {
  const h = hits({ proposal: doc({ type: 'revision', parent: '`proposals/does-not-exist` at commit `0000000`' }) });
  const hit = h.find((x) => x.rule === 'REG-08');
  assert.ok(hit, JSON.stringify(h));
  assert.match(hit.message, /`proposals\/does-not-exist` is not a proposal folder/);
});

test('REG-08 passes: a revision naming an existing folder; rejected: a revision with parent none, a proposal naming itself', () => {
  assert.deepEqual(hits({ proposal: doc({ type: 'revision', parent: '`proposals/y`' }), otherFolder: true }), []);
  const rev = hits({ proposal: doc({ type: 'revision', parent: 'none' }) });
  assert.ok(rules(rev).some((r) => /Type is revision but Parent is none/.test(r)), JSON.stringify(rev));
  const self = hits({ proposal: doc({ parent: '`proposals/x`' }) });
  assert.ok(rules(self).some((r) => /names itself as parent/.test(r)), JSON.stringify(self));
});

test('REG-08 rejected: a critique with parent none, or naming a folder it does not sit in', () => {
  const none = hits({ siblings: { 'CRITIQUE-g.md': doc({ title: 'Critique', type: 'critique', level: 'opinion', parent: 'none', operator: 'Grace Other' }) } });
  assert.ok(rules(none).some((r) => /a critique sits beside its parent and names it: `proposals\/x`/.test(r)), JSON.stringify(none));
  const elsewhere = hits({ siblings: { 'CRITIQUE-g.md': doc({ title: 'Critique', type: 'critique', level: 'opinion', parent: '`proposals/y`', operator: 'Grace Other' }) }, otherFolder: true });
  assert.ok(rules(elsewhere).some((r) => /names `proposals\/y` as parent; it sits beside what it answers/.test(r)), JSON.stringify(elsewhere));
});

// ---- REG-09 ----

test('REG-09 rejected: a decision-log row quoting a figure from a folder with no receipt; passes with the receipt, or with no figure', () => {
  const row = (text) => `| 2026-12-24 | ${text} | because | rpo-product (agent, under X) |\n`;
  const prose = repo({ log: row('Method `proposals/x` is promoted: false acceptance 1 of 4 on its fixture.') });
  const h = checkDecisionLog(prose.root);
  assert.equal(h.length, 1, JSON.stringify(h));
  assert.equal(h[0].rule, 'REG-09');
  assert.match(h[0].message, /2026-12-24 quotes a figure from `proposals\/x`, whose folder holds no receipt table/);
  assert.equal(h[0].text, '1 of 4');
  const withReceipt = repo({ proposal: doc({ level: 'controlled-result', body: RECEIPT }), log: row('Method `proposals/x` is promoted: false acceptance 1/4 on its fixture.') });
  assert.deepEqual(checkDecisionLog(withReceipt.root), []);
  const attribution = repo({ log: row('Pull request #1 (`proposals/x`) stays as the first proposal, relabelled under operator 1.') });
  assert.deepEqual(checkDecisionLog(attribution.root), [], 'a row with no figure is attribution, not a citation of results');
  const missing = repo({ log: row('`proposals/gone` reached 2% false rejection.') });
  assert.match(checkDecisionLog(missing.root)[0].message, /is not a proposal folder/);
});

test('receipt detection: header, separator and one data row under § Results / § Result / § Receipt only', () => {
  assert.equal(hasReceiptTable(RECEIPT), true);
  assert.equal(hasReceiptTable('## Result\n\n| a |\n|---|\n'), false, 'no data row');
  assert.equal(hasReceiptTable('## Receipt\n\n| a | b |\n|:---|---:|\n| 1 | 2 |\n'), true);
  assert.equal(hasReceiptTable('## Test plan\n\n| a | b |\n|---|---|\n| 1 | 2 |\n'), false);
});

test('command line: a folder declaring controlled-result without a receipt exits 1 naming REG-07; the repository exits 0', async () => {
  const { spawnSync } = await import('node:child_process');
  const { root, slug } = repo({ proposal: doc({ level: 'controlled-result' }) });
  const bad = spawnSync(process.execPath, [path.join(REPO_ROOT, 'scripts/check-evidence.mjs'), slug], { encoding: 'utf8' });
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  assert.match(bad.stdout, /REG-07 declares controlled-result but the document has no receipt/);
  assert.match(bad.stdout, /never a higher one/);
  const good = spawnSync(process.execPath, [path.join(REPO_ROOT, 'scripts/check-evidence.mjs')], { encoding: 'utf8' });
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /decision log read/);
  fs.rmSync(root, { recursive: true, force: true });
});
