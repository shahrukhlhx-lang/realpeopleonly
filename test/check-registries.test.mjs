// Tests for the registry half of scripts/check-evidence.mjs (PRD 5.0 §5a; REG-07, REG-08, REG-09 on rows of
// the four registries). Run: node --test test/check-registries.test.mjs
// Each case is a temp repository root holding one proposal folder (runner, fixtures, a receipt file and a
// reproduction) and registry/<kind>/<id>.md rows, so the test covers the path the gate runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkRegistries, checkAll, citedPaths, REGISTRY_KINDS, REPO_ROOT } from '../scripts/check-evidence.mjs';

const PROPOSAL = `# Proposal · x

| Field | Value |
|---|---|
| Type | method |
| Parent revision | none |
| Evidence level | implementation |
| Operator | Ada Example |
`;
const REPRO = (operator, level = 'independent-reproduction') => `# Reproduction · x

| Field | Value |
|---|---|
| Type | replication |
| Parent revision | \`proposals/x\` |
| Evidence level | ${level} |
| Operator | ${operator} |
| Declared affiliations | none |

## Result

| Case | Decision |
|---|---|
| s01 | supported |
`;

function table(fields) {
  return '| Field | Value |\n|---|---|\n' + Object.entries(fields).filter(([, v]) => v !== undefined).map(([k, v]) => `| ${k} | ${v} |`).join('\n') + '\n';
}
const COMMON = (id, over = {}) => ({ id: `\`${id}\``, date: '2026-12-24', author: 'Ada Example; rpo-research (claude-fable-5-1)', rung: 'controlled-result', bears_on: '`participation.reply.v1`', lineage: '`proposals/x/receipts/r0.receipt.json` at `abc1234`', status: 'recorded', next: 'Write a revision that adds a signal the paced client cannot set.', ...over });
const ROWS = {
  failures: (over = {}) => ({ ...COMMON('failure-2026-12-24-first-input-threshold'), what_failed: '`proposals/x` at `abc1234`', expected: '0 of 10 paced cases supported', observed: '10 of 10 supported', conditions: 'suite 0.1, `proposals/x/fixtures/cases.json`', reason: 'measured_worse: the thresholds are public', salvage: 'none', ...over }),
  hypotheses: (over = {}) => ({ ...COMMON('hypothesis-2026-12-24-edit-sessions', { rung: 'argument-with-assumptions', lineage: '`proposals/x/PROPOSAL.md` open question 4', status: 'open' }), statement: 'The edit-session count separates labelled human from labelled automated cases.', assumptions: '- the fixture labels are correct', would_confirm: 'fewer than 2 of 10 paced cases supported', would_refute: '10 of 10 still supported', test: 'none yet', ...over }),
  contradictions: (over = {}) => ({ ...COMMON('contradiction-2026-12-24-door-once', { rung: 'opinion', lineage: 'none', status: 'open' }), parties: '`brief/decision-log.md` and `proposals/x/PROPOSAL.md`', conflict: 'once at the door / per action', resolution_test: 'none yet', resolved_by: 'none', ...over }),
  'open-problems': (over = {}) => ({ ...COMMON('open-problem-2026-12-24-per-action-claim', { rung: 'opinion', lineage: 'none', status: 'open' }), question: 'Can one claim be per action and device-neutral?', why_open: 'One proposal tried; see `proposals/x`.', what_an_answer_looks_like: 'controlled-result on the public suite', constraints: 'the §6 evidence scope', claimed_by: 'none', ...over }),
};

function repo(rows = {}, { flat = [], readme = true, repro = null, frozen = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rpo-registry-'));
  const x = path.join(root, 'proposals', 'x');
  fs.mkdirSync(path.join(x, 'fixtures'), { recursive: true });
  fs.mkdirSync(path.join(x, 'receipts'));
  fs.writeFileSync(path.join(x, 'PROPOSAL.md'), PROPOSAL);
  fs.writeFileSync(path.join(x, 'fixtures', 'run.mjs'), 'export const run = () => 1;\n');
  fs.writeFileSync(path.join(x, 'fixtures', 'cases.json'), '{"cases":[]}');
  fs.writeFileSync(path.join(x, 'receipts', 'r0.receipt.json'), JSON.stringify({ outcome: 'failed', suite: frozen ? { id: 'public', version: '1.0', frozen: true } : { id: 'proposal-fixtures', version: null, frozen: false } }));
  if (repro) fs.writeFileSync(path.join(x, 'REPRODUCTION-other.md'), repro);
  fs.mkdirSync(path.join(root, 'brief'));
  fs.writeFileSync(path.join(root, 'brief', 'decision-log.md'), '# Decision log\n');
  for (const k of flat) { fs.mkdirSync(path.join(root, 'registry'), { recursive: true }); fs.writeFileSync(path.join(root, 'registry', `${k}.md`), '# one file\n'); }
  for (const [kind, list] of Object.entries(rows)) {
    const dir = path.join(root, 'registry', kind);
    fs.mkdirSync(dir, { recursive: true });
    if (readme) fs.writeFileSync(path.join(dir, 'README.md'), `# ${kind}\n`);
    for (const fields of list) {
      const id = fields.id.replace(/`/g, '');
      fs.writeFileSync(path.join(dir, `${fields.fileName || id}.md`), `# ${id}\n\n` + table({ ...fields, fileName: undefined }));
    }
  }
  return root;
}
const run = (rows, opts) => checkRegistries(repo(rows, opts)).hits;
const has = (h, rule, re) => assert.ok(h.some((x) => x.rule === rule && re.test(x.message)), `${rule} ${re} not in ${JSON.stringify(h, null, 1)}`);

test('the repository\'s own registries pass (the gate must be green on main)', () => {
  assert.deepEqual(checkAll(REPO_ROOT).hits, []);
});

test('passes: one honest row of each kind', () => {
  assert.deepEqual(run({ failures: [ROWS.failures()], hypotheses: [ROWS.hypotheses()], contradictions: [ROWS.contradictions()], 'open-problems': [ROWS['open-problems']()] }), []);
  assert.deepEqual(Object.keys(REGISTRY_KINDS), ['failures', 'hypotheses', 'contradictions', 'open-problems']);
});

test('passes: a hypothesis refuted by a failure row, a contradiction resolved by a receipt, the spoken field names', () => {
  const f = ROWS.failures();
  const h = ROWS.hypotheses({ status: 'refuted', rung: 'controlled-result', test: '`registry/failures/failure-2026-12-24-first-input-threshold.md`' });
  const c = ROWS.contradictions({ status: 'resolved', resolved_by: '`proposals/x/receipts/r0.receipt.json`' });
  const spoken = Object.fromEntries(Object.entries(ROWS['open-problems']()).map(([k, v]) => [k.replace(/_/g, ' '), v]));
  assert.deepEqual(run({ failures: [f], hypotheses: [h], contradictions: [c], 'open-problems': [spoken] }), []);
});

// ---- REG-08 ----

test('REG-08 rejected: a registry kept as one file', () => {
  const h = run({}, { flat: ['hypotheses'] });
  has(h, 'REG-08', /the hypotheses registry is one file; PRD 5\.0 §5a keeps one row per file under registry\/hypotheses\/<id>\.md/);
});

test('REG-08 rejected: missing lineage, next or bears_on; next of none', () => {
  for (const f of ['lineage', 'next', 'bears_on']) has(run({ failures: [ROWS.failures({ [f]: undefined })] }), 'REG-08', new RegExp(`no \`${f}\` field`));
  has(run({ failures: [ROWS.failures({ next: 'none' })] }), 'REG-08', /`next` is empty or none/);
});

test('REG-08 rejected: a kind\'s own field missing; a status word of another kind; a reason outside the enum', () => {
  has(run({ hypotheses: [ROWS.hypotheses({ would_refute: undefined })] }), 'REG-08', /no `would_refute` field \(PRD 5\.0 §5a: required on every hypotheses row\)/);
  has(run({ hypotheses: [ROWS.hypotheses({ status: 'untested' })] }), 'REG-08', /"untested" is not a hypotheses status/);
  has(run({ failures: [ROWS.failures({ reason: 'thresholds are public' })] }), 'REG-08', /reason starts with "thresholds"/);
  assert.deepEqual(run({ failures: [ROWS.failures({ status: 'retired' })] }), [], 'retired is a state of every kind (EX-07)');
});

test('REG-08 rejected: id not <kind>-<date>-<slug>, or not the file name', () => {
  has(run({ hypotheses: [ROWS.hypotheses({ id: '`H-04`' })] }), 'REG-08', /id is not <kind>-<yyyy-mm-dd>-<slug>/);
  has(run({ hypotheses: [{ ...ROWS.hypotheses(), fileName: 'h-04' }] }), 'REG-08', /and the file name "h-04\.md" differ/);
});

test('REG-08 rejected: a cited path that does not exist; lineage that is neither none nor a path; rows without an index', () => {
  has(run({ failures: [ROWS.failures({ what_failed: '`proposals/gone` at `abc1234`' })] }), 'REG-08', /cites `proposals\/gone`, which is not in this repository/);
  has(run({ failures: [ROWS.failures({ lineage: 'the critique, earlier today' })] }), 'REG-08', /`lineage` is neither `none` nor a path/);
  has(run({ failures: [ROWS.failures()] }, { readme: false }), 'REG-08', /no index README\.md/);
});

// ---- REG-07 ----

test('REG-07 rejected: a rung above what the row cites; real-world; not a rung', () => {
  has(run({ contradictions: [ROWS.contradictions({ rung: 'controlled-result' })] }), 'REG-07', /declares controlled-result but cites no receipt/);
  has(run({ 'open-problems': [ROWS['open-problems']({ rung: 'implementation', why_open: 'nothing yet' })] }), 'REG-07', /declares implementation but cites no proposal folder holding an executable/);
  has(run({ hypotheses: [ROWS.hypotheses({ assumptions: 'none' })] }), 'REG-07', /declares argument-with-assumptions but has no `assumptions` field/);
  has(run({ failures: [ROWS.failures({ rung: 'real-world' })] }), 'REG-07', /real-world validation is a release receipt/);
  has(run({ failures: [ROWS.failures({ rung: 'strong' })] }), 'REG-07', /"strong" is not a rung/);
  has(run({ failures: [ROWS.failures({ rung: undefined })] }), 'REG-07', /no `rung` field/);
});

test('REG-07: independent-reproduction only on a reproduction that passes at that rung', () => {
  const row = ROWS.failures({ rung: 'independent-reproduction', lineage: '`proposals/x/REPRODUCTION-other.md`' });
  assert.deepEqual(run({ failures: [row] }, { repro: REPRO('Grace Other (operator 2)') }), []);
  has(run({ failures: [row] }, { repro: REPRO('Ada Example (operator 1)') }), 'REG-07', /cites no REPRODUCTION-\*\.md that passes at independent-reproduction/);
  // a lower rung than the evidence supports is always allowed
  assert.deepEqual(run({ failures: [ROWS.failures({ rung: 'opinion' })] }), []);
});

// ---- REG-09 ----

test('REG-09 rejected: a hypothesis flipped from prose; under_test with no proposal', () => {
  has(run({ hypotheses: [ROWS.hypotheses({ status: 'supported', test: 'the critique argues it convincingly' })] }), 'REG-09', /flips to supported only on a receipt, a failure row or a reproduction/);
  has(run({ hypotheses: [ROWS.hypotheses({ status: 'refuted', lineage: 'none', test: 'none yet' })] }), 'REG-09', /flips to refuted/);
  has(run({ hypotheses: [ROWS.hypotheses({ status: 'under_test', lineage: 'none', test: 'someone is on it' })] }), 'REG-09', /under_test names the run or proposal/);
});

test('REG-09 rejected: resolved, answered, dissolved, superseded, salvaged without what settled them', () => {
  has(run({ contradictions: [ROWS.contradictions({ status: 'resolved', resolved_by: 'agreed on the board' })] }), 'REG-09', /`resolved_by` cites no receipt/);
  has(run({ 'open-problems': [ROWS['open-problems']({ status: 'answered', why_open: 'tried once', lineage: 'none' })] }), 'REG-09', /answered, but the row cites no result/);
  has(run({ 'open-problems': [ROWS['open-problems']({ status: 'dissolved' })] }), 'REG-09', /cites no brief\/decision-log\.md row/);
  has(run({ failures: [ROWS.failures({ status: 'superseded', lineage: 'none', what_failed: 'r0', conditions: 'suite 0.1' })] }), 'REG-09', /superseded, but the row cites no receipt of a later run against a frozen suite/);
  has(run({ failures: [ROWS.failures({ status: 'salvaged' })] }), 'REG-09', /salvaged, but no proposal or registry row cites failure-2026-12-24-first-input-threshold/);
});

test('citedPaths reads links relative to registry/<kind>/ and drops anchors', () => {
  assert.deepEqual(citedPaths('[r0](../../proposals/x/receipts/r0.receipt.json) and `brief/decision-log.md#2026-12-24`'), ['proposals/x/receipts/r0.receipt.json', 'brief/decision-log.md']);
});

test('citedPaths resolves a link from the citing file, reads problem.md, and leaves web links alone', () => {
  const from = 'registry/hypotheses/h.md';
  assert.deepEqual(citedPaths('[f](../failures/x.md)', from), ['registry/failures/x.md']);
  assert.deepEqual(citedPaths('[`registry/README.md`](../README.md)', from), ['registry/README.md']);
  assert.deepEqual(citedPaths('problem.md 1.1 at `db9d67c`', from), ['problem.md']);
  assert.deepEqual(citedPaths('[p](../../problem.md#sub-questions)', from), ['problem.md']);
  assert.deepEqual(citedPaths('[s](https://example.org/docs/page.md) and [here](#next)', from), []);
  assert.deepEqual(citedPaths('[wrong](../registry/x.md)', from), ['registry/registry/x.md'], 'a link that would 404 for a reader is not repaired');
});

test('a receipt on a folder\'s own fixtures lends implementation, and does not supersede a failure (brief 0.5)', () => {
  const own = { frozen: false };
  has(run({ failures: [ROWS.failures()] }, own), 'REG-07', /cites no receipt of a run against a named, frozen version/);
  assert.deepEqual(run({ failures: [ROWS.failures({ rung: 'implementation' })] }, own), []);
  has(run({ failures: [ROWS.failures({ rung: 'implementation', status: 'superseded' })] }, own), 'REG-09', /clears a fixed set of cases it has seen has not reversed the failure/);
  assert.deepEqual(run({ failures: [ROWS.failures({ status: 'superseded' })] }), []);
});
