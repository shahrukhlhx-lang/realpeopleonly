// Tests for scripts/check-manifest.mjs. Run: node --test test/check-manifest.test.mjs
// Each case is a temp repository root with the files the check reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkManifest, sourceFacts, writeManifest, REPO_ROOT } from '../scripts/check-manifest.mjs';

const RULE = '| Claim type | One of `participation` (a person took part), `space` (a design), `declaration` (an agent says so (as in `Web Bot Auth`); added later), `other`. |';
const entry = (claim, status = 'registered') => `# Entry\n\n| Field | Value |\n|---|---|\n| Claim type | \`${claim}\`. A sentence naming \`other\` things. |\n| Evidence status | \`${status}\`. No reproduction. |\n`;
const line = (slug, claim, status = 'registered') => `| [\`${slug}\`](./${slug}.md) | \`${claim}\` | someone | ${status} |\n`;
const good = () => ({ problem: { version: '1.1' }, brief: { version: '0.4', round: 1 }, registry: { claim_types: ['participation', 'space', 'declaration', 'other'], operated_by_realpeopleonly: ['participation'], entries: 2 } });

function repo({ manifest = good(), entries = { a: entry('participation'), b: entry('declaration') }, index = line('a', 'participation') + line('b', 'declaration'), rule = RULE, brief = '| Brief version | 0.4 |\n| Round | 1 (the loop). Round 0 is closed. |\n' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rpo-manifest-'));
  for (const d of ['agents', 'registry', 'brief']) fs.mkdirSync(path.join(root, d));
  fs.writeFileSync(path.join(root, 'agents/manifest.json'), typeof manifest === 'string' ? manifest : JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'registry/README.md'), `| Field | Rule |\n|---|---|\n${rule}\n\n## Entries\n\n| Slug | Claim type | Operator | Status |\n|---|---|---|---|\n${index}`);
  for (const [s, t] of Object.entries(entries)) fs.writeFileSync(path.join(root, 'registry', `${s}.md`), t);
  fs.writeFileSync(path.join(root, 'problem.md'), '| Statement version | 1.1 |\n');
  fs.writeFileSync(path.join(root, 'brief/brief.md'), brief);
  return root;
}
const has = (hits, re) => assert.ok(hits.some((h) => re.test(h)), `${re} not in ${JSON.stringify(hits, null, 1)}`);
const withManifest = (edit) => { const m = good(); edit(m); return checkManifest(repo({ manifest: m })); };

test('passes when every repeated fact equals its source', () => {
  assert.deepEqual(checkManifest(repo()), []);
  assert.deepEqual(sourceFacts(repo()).claimTypes, ['participation', 'space', 'declaration', 'other'], 'a code span inside a bracket is not a value');
});

test('the drift of 24 December is named field by field: 3 of 11 entries, no declaration, old versions, old round', () => {
  const h = withManifest((m) => { m.registry.entries = 3; m.registry.claim_types = ['participation', 'space', 'other']; m.problem.version = '1.0'; m.brief = { version: '0.3', round: 0 }; });
  assert.equal(h.length, 5, JSON.stringify(h));
  has(h, /registry\.entries is 3; .* says 2/);
  has(h, /claim_types lacks "declaration"/);
  has(h, /problem\.version is "1\.0"; problem\.md says "1\.1"/);
  has(h, /brief\.version is "0\.3"; .* says "0\.4"/);
  has(h, /brief\.round is 0; .* says 1/);
});

test('fails: a type the registry does not name, an operated type not listed, a missing field, broken JSON', () => {
  has(withManifest((m) => m.registry.claim_types.push('mood')), /has "mood", which registry\/README\.md does not name/);
  has(withManifest((m) => { m.registry.operated_by_realpeopleonly = ['identity']; }), /operated_by_realpeopleonly has "identity"/);
  has(withManifest((m) => { delete m.registry; }), /registry\.entries is undefined/);
  has(checkManifest(repo({ manifest: '{' })), /not readable JSON/);
});

test('fails: a policy, template or page path that is not in the repository; null and web addresses pass', () => {
  has(withManifest((m) => { m.policies = { release: 'docs/release-policy.md' }; }), /policies\.release names "docs\/release-policy\.md", which is not in this repository/);
  has(withManifest((m) => { m.submission = { template: '../TEMPLATE.md' }; }), /submission\.template names/);
  assert.deepEqual(withManifest((m) => { m.policies = { problem: 'problem.md', privacy: 'https://example.org/privacy', agent_mandate: null }; }), []);
});

test('fails: the index misses an entry, lists one that is gone, or disagrees on claim type or status', () => {
  has(checkManifest(repo({ index: line('a', 'participation') })), /no row for registry\/b\.md/);
  has(checkManifest(repo({ index: line('a', 'participation') + line('b', 'declaration') + line('c', 'space') })), /lists "c"; registry\/c\.md does not exist/);
  has(checkManifest(repo({ index: line('a', 'space') + line('b', 'declaration') })), /gives "a" claim type "space"; the entry says "participation"/);
  has(checkManifest(repo({ index: line('a', 'participation', 'qualified') + line('b', 'declaration') })), /status "qualified"; the entry says "registered"/);
  has(checkManifest(repo({ entries: { a: entry('participation'), b: entry('mood') } })), /claim type "mood" is not one/);
});

test('an index row for a registry kept in its own folder is not an entry', () => {
  assert.deepEqual(checkManifest(repo({ index: line('a', 'participation') + line('b', 'declaration') + '| [`hypotheses/`](./hypotheses/README.md) | one statement | 11 rows | open |\n' })), []);
});

test('a source that cannot be read fails; it is never a silent pass, and --write refuses', () => {
  has(checkManifest(repo({ rule: '| Other | x |' })), /no `Claim type` rule row/);
  const root = repo({ brief: '# no table\n' });
  has(checkManifest(root), /no `Brief version` row/);
  assert.throws(() => writeManifest(root), /Brief version/);
});

test('writeManifest repairs the five facts and leaves the rest of the file as it was', () => {
  const m = good(); m.registry.entries = 9; m.registry.claim_types = []; m.registry.operated_by_realpeopleonly = []; m.brief.round = 0; m.updated = '2026-12-24';
  const root = repo({ manifest: m });
  writeManifest(root);
  assert.deepEqual(checkManifest(root), []);
  const after = JSON.parse(fs.readFileSync(path.join(root, 'agents/manifest.json'), 'utf8'));
  assert.equal(after.updated, '2026-12-24');
  assert.deepEqual(after.registry.operated_by_realpeopleonly, []);
});

test('this repository: the manifest agrees with the registry, the problem and the brief', () => {
  assert.deepEqual(checkManifest(REPO_ROOT), []);
});
