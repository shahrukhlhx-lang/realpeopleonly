// Tests for scripts/check-public.mjs. Run: node --test test/check-public.test.mjs
// Two halves, both required. "Passes" are the false positives real pull requests hit and
// must never return; "still caught" are the leaks the gate exists for and must never pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkText, checkPath } from '../scripts/check-public.mjs';

const ids = (text, file = 'proposals/x/PROPOSAL.md') => checkText(file, text, []).map((h) => h.id);
const clean = (text, file) => assert.deepEqual(ids(text, file), [], `expected clean: ${text}`);
const caught = (rule, text, file) => assert.ok(ids(text, file).includes(rule), `expected ${rule}: ${text}`);

test('PUB-03 passes a model id in the Agent row and the Agent trailer', () => {
  clean('| Agent and version | claude-fable-5-1, run locally by the operator |');
  clean('Agent: rpo-research (claude-fable-5-1)');
  clean('Prepared with claude-opus-4-1 and reviewed by the operator.');
});

test('PUB-03 still catches internal lane names', () => {
  for (const lane of ['claude-test', 'claude-product', 'claude-hosting-devops', 'claude-lawyer', 'Claude-Research']) caught('PUB-03', `written by ${lane}`);
  caught('PUB-03', 'the `product` lane owns this');
  caught('PUB-03', 'every lane posts its report');
  caught('PUB-03', 'see board.mjs and commit.sh');
});

test('PUB-03 passes "harness" in the evaluation sense', () => {
  clean('The agent drafted this document, the fixture set and the harness.');
  clean('Synthetic fixtures in `fixtures/`, the harness or steps to run them, the expected results.');
  clean('the public suite, harness, baseline');
  clean('run the harness before signing off');
});

test('PUB-03 still catches the internal process called harness', () => {
  caught('PUB-03', 'the harness pauses itself and posts');
  caught('PUB-03', 'the harness dispatches the item next tick');
  caught('PUB-03', 'reported in harness tick three');
  caught('PUB-03', 'scripts/rpo-harness/tick.mjs');
});

test('PUB-01 passes a plain quotation of published text and still catches an italic one', () => {
  clean('The proposal says "the method measures time, not origin" and is right.');
  caught('PUB-01', 'He put it as *"the method measures time, not origin"* in the room.');
  caught('PUB-01', 'the founder said it should ship on Monday');
  caught('PUB-01', 'founder, 23 Dec: “keep it”');
});

test('PUB-02, PUB-04..07 still catch ids, private paths, contacts and secrets', () => {
  caught('PUB-02', 'tracked as B-055 on the board');
  caught('PUB-02', 'registered DA-06');
  caught('PUB-04', 'see docs/realpeopleonly/prd.md');
  caught('PUB-04', '/Users/someone/Projects/x');
  caught('PUB-05', 'write to someone@gmail.com');
  clean('write to hello@realpeopleonly.com');
  caught('PUB-06', 'call +971 50 123 4567');
  caught('PUB-07', 'token = "abcdefghijklmnopqrstuvwxyz1234"');
});

test('PUB-00 path rules: private-pack names and off-list paths fail, published paths pass', () => {
  assert.equal(checkPath('docs/prd.md')?.id, 'PUB-00');
  assert.equal(checkPath('agents/test.md')?.id, 'PUB-00');
  assert.equal(checkPath('plans/queue/_intent_x.md')?.id, 'PUB-00');
  assert.equal(checkPath('notes/private.md')?.id, 'PUB-00');
  assert.equal(checkPath('proposals/x/PROPOSAL.md'), null);
  assert.equal(checkPath('agents/manifest.json'), null);
  assert.equal(checkPath('attempts/README.md'), null);
  assert.equal(checkPath('attempts/x/plan.md'), null);
  assert.equal(checkPath('attempts/x/count.py'), null);
  assert.equal(checkPath('attempts/x/participants.csv')?.id, 'PUB-00');   // plans, results and programs only, no data file
  assert.equal(checkPath('attempts/who-switched/printed-2026-12-29.txt'), null);   // the printed page of the count, by name
  assert.equal(checkPath('attempts/who-switched/printed-2026-12-30.txt')?.id, 'PUB-00');
  assert.equal(checkPath('attempts/x/printed-2026-12-29.txt')?.id, 'PUB-00');
  assert.equal(checkPath('attempts/who-switched/participants.txt')?.id, 'PUB-00');
  assert.equal(checkPath('attempts/human-only-rule/run.mjs'), null);   // the programs of try 2, by name
  for (const f of ['compare', 'count-claude', 'count-codex', 'fill', 'readers', 'test-claude', 'test-codex']) assert.equal(checkPath(`attempts/human-only-rule/${f}.mjs`), null);
  assert.equal(checkPath('attempts/human-only-rule/other.mjs')?.id, 'PUB-00');
  assert.equal(checkPath('attempts/x/run.mjs')?.id, 'PUB-00');
  assert.equal(checkPath('attempts/human-only-rule/records.jsonl')?.id, 'PUB-00');
  assert.equal(checkPath('attempts/runs/runs/001/out.jsonl')?.id, 'PUB-00');
  assert.equal(checkPath('test/check-public.test.mjs'), null);
});

test('PUB-00 docs/ is a closed list: the release policy and the public mandate pass, anything else under docs/ fails', () => {
  assert.equal(checkPath('docs/release-policy.md'), null);
  assert.equal(checkPath('docs/agent-mandate.md'), null);
  assert.equal(checkPath('docs/agent-mandate-public.md')?.id, 'PUB-00');   // the private pack's filename for the same text
  assert.equal(checkPath('docs/agent-mandate.txt')?.id, 'PUB-00');
  assert.equal(checkPath('docs/mandate/agent-mandate.md')?.id, 'PUB-00');
  assert.equal(checkPath('docs/prd.md')?.id, 'PUB-00');
  assert.equal(checkPath('docs/owner-decisions.md')?.id, 'PUB-00');
});

test('PUB-00 root files: NOTICE passes by name, a NOTICE anywhere else or under another name fails', () => {
  assert.equal(checkPath('NOTICE'), null);
  assert.equal(checkPath('LICENSE'), null);
  assert.equal(checkPath('NOTICE.md')?.id, 'PUB-00');
  assert.equal(checkPath('legal/NOTICE')?.id, 'PUB-00');
  assert.equal(checkPath('COPYRIGHT')?.id, 'PUB-00');
});
