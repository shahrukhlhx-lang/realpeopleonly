#!/usr/bin/env node
// REG-11 · the agent manifest says what the files it describes say. Node built-ins only.
//
// agents/manifest.json is the first thing an agent reads, and it repeats facts whose source is elsewhere in
// this repository. Each repeated fact is compared with its source; a difference fails with both values:
//
//   registry.entries       the number of entry files registry/<slug>.md (README.md is the index, not an entry)
//   registry.claim_types   the values of the `Claim type` rule in registry/README.md, as a set
//   problem.version        `Statement version` in problem.md
//   brief.version, .round  `Brief version` and `Round` in brief/brief.md
//   policies.*, submission.template, pages.source_agents   a repository path exists; null and web addresses are
//                          left alone (a web address is read on the domain, not here)
//
// The index table in registry/README.md is compared too: one row per entry file, the same claim type and the
// same evidence status as the entry, and an entry's claim type is one the rule names. A count that matched
// while the index missed a row would still send an agent to an incomplete list.
//
// Usage:
//   node scripts/check-manifest.mjs            compare; exit 1 with every difference
//   node scripts/check-manifest.mjs --write    write the five manifest facts from their sources, then compare.
//                                              The index and the entries are written by people and agents, never here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = 'agents/manifest.json';
const INDEX = 'registry/README.md';

const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');
// The value cell of a `| Field | Value |` row; the value may itself hold no unescaped pipe.
function row(md, field) {
  for (const line of md.split('\n')) {
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
    if (cells.length >= 4 && cells[1].toLowerCase() === field.toLowerCase()) return cells[2];
  }
  return null;
}
const firstCode = (cell) => (cell || '').match(/`([^`]+)`/)?.[1] ?? null;

// The facts as their sources state them. A source that cannot be read is a problem, never a silent pass.
export function sourceFacts(root = REPO_ROOT) {
  const problems = [];
  const index = read(root, INDEX);
  // In the rule each value is a code span followed by its meaning in brackets, `other` last and bare.
  // Code spans inside the brackets (dates, examples) are not values.
  let rule = row(index, 'Claim type') || '';
  for (let prev; prev !== rule;) { prev = rule; rule = rule.replace(/\([^()]*\)/g, ''); }
  const claimTypes = [...rule.matchAll(/`([a-z][a-z-]*)`/g)].map((m) => m[1]);
  if (!claimTypes.length) problems.push(`${INDEX}: no \`Claim type\` rule row with values to read`);
  const slugs = fs.readdirSync(path.join(root, 'registry')).filter((n) => n.endsWith('.md') && n !== 'README.md').map((n) => n.slice(0, -3)).sort();
  const problemVersion = row(read(root, 'problem.md'), 'Statement version')?.match(/^\d+(?:\.\d+)+/)?.[0] ?? null;
  if (!problemVersion) problems.push('problem.md: no `Statement version` row to read');
  const brief = read(root, 'brief/brief.md');
  const briefVersion = row(brief, 'Brief version')?.match(/^\d+(?:\.\d+)+/)?.[0] ?? null;
  if (!briefVersion) problems.push('brief/brief.md: no `Brief version` row to read');
  const roundText = row(brief, 'Round')?.match(/^\d+/)?.[0];
  if (roundText === undefined) problems.push('brief/brief.md: no `Round` row starting with a number to read');
  return { claimTypes, slugs, problemVersion, briefVersion, briefRound: roundText === undefined ? null : Number(roundText), problems };
}

export function checkManifest(root = REPO_ROOT) {
  const src = sourceFacts(root);
  const hits = [...src.problems];
  let m;
  try { m = JSON.parse(read(root, MANIFEST)); } catch (e) { return [...hits, `${MANIFEST}: not readable JSON (${e.message})`]; }
  const same = (field, got, want, from) => { if (want !== null && got !== want) hits.push(`${MANIFEST} ${field} is ${JSON.stringify(got)}; ${from} says ${JSON.stringify(want)}`); };
  same('registry.entries', m.registry?.entries, src.slugs.length, 'the count of registry/<slug>.md files');
  same('problem.version', m.problem?.version, src.problemVersion, 'problem.md');
  same('brief.version', m.brief?.version, src.briefVersion, 'brief/brief.md');
  same('brief.round', m.brief?.round, src.briefRound, 'brief/brief.md');
  const listed = Array.isArray(m.registry?.claim_types) ? m.registry.claim_types : [];
  if (src.claimTypes.length) {
    for (const t of src.claimTypes) if (!listed.includes(t)) hits.push(`${MANIFEST} registry.claim_types lacks "${t}", which ${INDEX} names`);
    for (const t of listed) if (!src.claimTypes.includes(t)) hits.push(`${MANIFEST} registry.claim_types has "${t}", which ${INDEX} does not name`);
  }
  for (const t of m.registry?.operated_by_realpeopleonly ?? []) if (!listed.includes(t)) hits.push(`${MANIFEST} registry.operated_by_realpeopleonly has "${t}", which its claim_types does not list`);

  const paths = { ...Object.fromEntries(Object.entries(m.policies ?? {}).map(([k, v]) => [`policies.${k}`, v])), 'submission.template': m.submission?.template, 'pages.source_agents': m.pages?.source_agents };
  for (const [field, p] of Object.entries(paths)) {
    if (p == null || /^https?:\/\//.test(p)) continue;
    if (typeof p !== 'string' || path.posix.normalize(p).startsWith('..') || path.isAbsolute(p) || !fs.existsSync(path.join(root, p))) hits.push(`${MANIFEST} ${field} names ${JSON.stringify(p)}, which is not in this repository`);
  }

  // The index table (rows that link into registry/<kind>/ are other registries, not entries): | [`slug`](./slug.md) | `claim` | operator | status |
  const rows = new Map();
  for (const line of read(root, INDEX).split('\n')) {
    const r = line.match(/^\|\s*\[`([^`\/]+)`\]\(\.\/([^)\/]+)\.md\)\s*\|(.*)\|\s*$/);
    if (!r) continue;
    const cells = r[3].split(/(?<!\\)\|/).map((c) => c.trim());
    if (r[1] !== r[2]) hits.push(`${INDEX} row "${r[1]}" links to ${r[2]}.md`);
    if (rows.has(r[1])) hits.push(`${INDEX} lists "${r[1]}" twice`);
    rows.set(r[1], { claim: firstCode(cells[0]), status: cells.at(-1).replace(/`/g, '') });
  }
  for (const slug of rows.keys()) if (!src.slugs.includes(slug)) hits.push(`${INDEX} lists "${slug}"; registry/${slug}.md does not exist`);
  for (const slug of src.slugs) {
    const file = `registry/${slug}.md`;
    const md = read(root, file);
    const claim = firstCode(row(md, 'Claim type'));
    const status = firstCode(row(md, 'Evidence status'));
    if (!claim) hits.push(`${file}: no \`Claim type\` row naming a type`);
    else if (src.claimTypes.length && !src.claimTypes.includes(claim)) hits.push(`${file}: claim type "${claim}" is not one ${INDEX} names`);
    const idx = rows.get(slug);
    if (!idx) { hits.push(`${INDEX} has no row for registry/${slug}.md`); continue; }
    if (claim && idx.claim !== claim) hits.push(`${INDEX} gives "${slug}" claim type "${idx.claim}"; the entry says "${claim}"`);
    if (status !== idx.status) hits.push(`${INDEX} gives "${slug}" status "${idx.status}"; the entry says "${status}"`);
  }
  return hits;
}

// Writes the five facts and nothing else; refuses when a source cannot be read.
export function writeManifest(root = REPO_ROOT) {
  const src = sourceFacts(root);
  if (src.problems.length) throw new Error(src.problems.join('; '));
  const file = path.join(root, MANIFEST);
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  m.registry.entries = src.slugs.length;
  m.registry.claim_types = src.claimTypes;
  m.problem.version = src.problemVersion;
  m.brief.version = src.briefVersion;
  m.brief.round = src.briefRound;
  fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n');
}

function main(argv) {
  if (argv.some((a) => a !== '--write')) { console.error('usage: check-manifest.mjs [--write]'); return 2; }
  if (argv.includes('--write')) writeManifest();
  const hits = checkManifest();
  for (const h of hits) console.log(h);
  if (hits.length) {
    console.log(`\ncheck-manifest: ${hits.length} difference(s). For the manifest's own fields: node scripts/check-manifest.mjs --write`);
    return 1;
  }
  console.log(`check-manifest: clean (${sourceFacts().slugs.length} registry entries).`);
  return 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
