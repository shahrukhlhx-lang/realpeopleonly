#!/usr/bin/env node
// Evidence ladder, method lineage and "results outrank prose" as intake checks. Node built-ins only.
//
// Adopted on the founder's word of 2026-12-24 (brief/decision-log.md, the external assessment):
// experimental results, not prose, determine progress, and a document says where on the ladder it
// stands. Three rules, one check:
//
// REG-07 · evidence level. Every PROPOSAL.md, CRITIQUE-*.md and REPRODUCTION-*.md under proposals/<slug>/
//   carries an `Evidence level` row naming one rung of the ladder, lowest first:
//     opinion < consensus < argument-with-assumptions < implementation < controlled-result
//            < independent-reproduction < proof < real-world
//   The check refuses a rung the folder cannot support, and says what is missing:
//     argument-with-assumptions  a § Assumptions section with at least one listed assumption
//     implementation             an executable file in the folder (fixtures/run.mjs, a .js/.py/.sh runner)
//     controlled-result          fixtures/*.json AND a receipt: a table under § Results, § Result or § Receipt
//     independent-reproduction   everything controlled-result needs, in a reproduction, whose Operator row
//                                differs from the parent PROPOSAL.md's Operator and whose Declared
//                                affiliations row does not say "not independent"
//     proof                      a § Assumptions section with at least one listed assumption (a proof holds
//                                within its assumptions; unstated ones are not a proof)
//     real-world                 refused in a proposal folder: real-world validation is a release receipt
//                                (docs/release-policy.md § Public release receipt), never a submission's claim
//   A document may always declare a LOWER rung than it could support; it may never declare a higher one.
//
// REG-08 · lineage. The `Parent` (or `Parent revision`) row is `none` or names `proposals/<slug>`, and that
//   folder exists in this repository. PROPOSAL.md may not name itself; a Type of revision must name a parent;
//   a critique or reproduction sits beside its parent and names the folder it is in. A commit hash after
//   the path is recorded, not verified (a shallow checkout cannot see it).
//
// REG-09 · results outrank prose. A row of brief/decision-log.md that names proposals/<slug> and quotes a
//   figure (n of m, n/m, a percentage, ms, percentage points) cites a folder that holds a receipt table.
//   A figure taken from prose of a folder with no receipt fails with the row's date and the folder named.
//   A row that names a folder for attribution or publication, with no figure, is not a citation of its results.
//
//   node scripts/check-evidence.mjs                  every proposals/*/ folder and the decision log
//   node scripts/check-evidence.mjs proposals/<slug> one folder (the decision log is not read)
//   node scripts/check-evidence.mjs --json
//
// Exit 0 when clean, 1 on any hit, 2 on usage error. Every hit prints file:line: REG-0N message · «text».
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tableRow, sections } from './check-proposals.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');

export const LADDER = ['opinion', 'consensus', 'argument-with-assumptions', 'implementation', 'controlled-result', 'independent-reproduction', 'proof', 'real-world'];
export const EXECUTABLE = /\.(mjs|cjs|js|ts|py|sh|rb|go|rs)$/i;
export const RECEIPT_SECTIONS = /^(results?|receipts?|command and output)\b/i;
export const FIGURE = /\b\d+ of \d+\b|\b\d+\/\d+\b|\b\d+(?:\.\d+)?\s?%|\b\d+(?:\.\d+)?\s?(?:ms|pp|percentage points)\b/i;

function lineOfRow(md, field) {
  const re = new RegExp(`^\\|\\s*${field}\\s*\\|`, 'im');
  const i = md.split('\n').findIndex((l) => re.test(l));
  return i < 0 ? 1 : i + 1;
}

export function evidenceLevel(md) {
  const raw = tableRow(md, 'Evidence level');
  if (raw == null) return { level: null, raw: null, line: 1 };
  const word = raw.replace(/[`*_]/g, '').trim().split(/[\s(,;·]/)[0].toLowerCase();
  return { level: word, raw, line: lineOfRow(md, 'Evidence level') };
}

// `none`, or the first proposals/<slug> named; anything else is malformed.
export function parentOf(md) {
  const raw = tableRow(md, 'Parent') ?? tableRow(md, 'Parent revision');
  const line = tableRow(md, 'Parent') != null ? lineOfRow(md, 'Parent') : lineOfRow(md, 'Parent revision');
  if (raw == null) return { parent: null, raw: null, line };
  const clean = raw.replace(/[`*_]/g, '').trim();
  if (/^none\b/i.test(clean)) return { parent: 'none', raw, line };
  const m = clean.match(/proposals\/([a-z0-9][a-z0-9-]*)/i);
  return { parent: m ? m[1].toLowerCase() : '', raw, line };
}

// The accountable name: text before the first bracket or separator, lower-cased.
export function normaliseOperator(raw) {
  return (raw || '').replace(/[`*_]/g, '').split(/[(,;·|]/)[0].replace(/\s+/g, ' ').trim().toLowerCase();
}

// A receipt is a Markdown table (header, separator, at least one data row) under a results heading.
export function hasReceiptTable(md) {
  const secs = sections(md);
  for (const [name, sec] of Object.entries(secs)) {
    if (!RECEIPT_SECTIONS.test(name)) continue;
    const rows = sec.lines.map((l) => l.s.trim());
    for (let i = 0; i + 2 < rows.length; i++) {
      if (rows[i].startsWith('|') && /^\|\s*:?-{3,}/.test(rows[i + 1]) && rows[i + 2].startsWith('|')) return true;
    }
  }
  return false;
}

export function hasAssumptions(md) {
  const sec = sections(md).assumptions;
  if (!sec) return false;
  return sec.lines.some((l) => /^\s*(?:[-*+]|\d+[.)])\s+\S/.test(l.s));
}

function listFiles(dir) {
  const out = [];
  const walk = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else out.push(p); } };
  if (fs.existsSync(dir)) walk(dir);
  return out;
}

export function folderSupports(dir) {
  const files = listFiles(dir);
  const fixtures = files.filter((f) => path.basename(path.dirname(f)) === 'fixtures' && f.endsWith('.json'));
  const executables = files.filter((f) => EXECUTABLE.test(f));
  return { fixtures, executables };
}

export function docKind(fileName) {
  if (fileName === 'PROPOSAL.md') return 'proposal';
  if (/^REPRODUCTION-/i.test(fileName)) return 'reproduction';
  if (/^CRITIQUE-/i.test(fileName)) return 'critique';
  return 'other';
}

// One document. `ctx`: { dir, slug, file, md, root, parentProposalMd }.
export function checkDocument(ctx) {
  const { dir, slug, file, md, root } = ctx;
  const rel = path.relative(root, path.join(dir, file)).replace(/\\/g, '/');
  const hits = [];
  const kind = docKind(file);
  const type = (tableRow(md, 'Type') || '').toLowerCase();
  const isReproduction = kind === 'reproduction' || /\b(replication|reproduction)\b/.test(type);

  // REG-08 lineage first: the evidence rule for reproductions needs the parent.
  const { parent, raw: parentRaw, line: parentLine } = parentOf(md);
  let parentMd = null;
  if (parentRaw == null) {
    hits.push({ file: rel, line: 1, rule: 'REG-08', message: 'no Parent row; `none` or `proposals/<slug>` (see proposals/TEMPLATE.md)', text: 'Parent' });
  } else if (parent === '') {
    hits.push({ file: rel, line: parentLine, rule: 'REG-08', message: 'Parent names neither `none` nor `proposals/<slug>`', text: parentRaw });
  } else if (parent === 'none') {
    if (kind !== 'proposal') hits.push({ file: rel, line: parentLine, rule: 'REG-08', message: `a ${kind} sits beside its parent and names it: \`proposals/${slug}\``, text: parentRaw });
    else if (/\brevision\b/.test(type)) hits.push({ file: rel, line: parentLine, rule: 'REG-08', message: 'Type is revision but Parent is none; a revision names the entry it revises', text: parentRaw });
  } else {
    const parentDir = path.join(root, 'proposals', parent);
    const parentPath = path.join(parentDir, 'PROPOSAL.md');
    if (!fs.existsSync(parentPath)) hits.push({ file: rel, line: parentLine, rule: 'REG-08', message: `Parent \`proposals/${parent}\` is not a proposal folder in this repository (no proposals/${parent}/PROPOSAL.md)`, text: parentRaw });
    else if (kind === 'proposal' && parent === slug) hits.push({ file: rel, line: parentLine, rule: 'REG-08', message: 'PROPOSAL.md names itself as parent; a first entry says `none`, a revision names the earlier folder', text: parentRaw });
    else if (kind !== 'proposal' && parent !== slug) hits.push({ file: rel, line: parentLine, rule: 'REG-08', message: `a ${kind} in proposals/${slug}/ names \`proposals/${parent}\` as parent; it sits beside what it answers, or moves there`, text: parentRaw });
    else parentMd = fs.readFileSync(parentPath, 'utf8');
  }

  // REG-07 evidence level.
  const { level, raw: levelRaw, line: levelLine } = evidenceLevel(md);
  if (levelRaw == null) {
    hits.push({ file: rel, line: 1, rule: 'REG-07', message: `no Evidence level row; one of ${LADDER.join(' < ')} (see proposals/TEMPLATE.md)`, text: 'Evidence level' });
    return hits;
  }
  if (!LADDER.includes(level)) {
    hits.push({ file: rel, line: levelLine, rule: 'REG-07', message: `"${level}" is not a rung of the ladder: ${LADDER.join(' < ')}`, text: levelRaw });
    return hits;
  }
  const support = folderSupports(dir);
  const need = (what) => hits.push({ file: rel, line: levelLine, rule: 'REG-07', message: `declares ${level} but ${what}`, text: levelRaw });
  switch (level) {
    case 'opinion':
    case 'consensus':
      break;
    case 'argument-with-assumptions':
      if (!hasAssumptions(md)) need('has no § Assumptions section with at least one listed assumption; an argument without its assumptions is an opinion');
      break;
    case 'implementation':
      if (!support.executables.length) need('the folder holds no executable file (a runner such as fixtures/run.mjs); without one the claim is argument-with-assumptions at most');
      break;
    case 'controlled-result':
      if (!support.fixtures.length) need('the folder has no fixtures/*.json; a controlled result is run on fixtures anyone can re-run');
      if (!hasReceiptTable(md)) need('the document has no receipt: a table under § Results, § Result or § Receipt with the figures the run produced');
      break;
    case 'independent-reproduction': {
      if (!isReproduction) need(`only a reproduction (REPRODUCTION-<slug>.md, Type replication) can be one; a ${kind} is not`);
      if (!support.fixtures.length) need('the folder has no fixtures/*.json; a reproduction re-runs the parent\'s fixtures');
      if (!hasReceiptTable(md)) need('the document has no receipt: a table under § Results, § Result or § Receipt with the figures the run produced');
      const affil = tableRow(md, 'Declared affiliations') || '';
      if (/\bnot independent\b/i.test(affil)) need('its own Declared affiliations row says "not independent"; declare controlled-result');
      if (parentMd) {
        const mine = normaliseOperator(tableRow(md, 'Operator'));
        const theirs = normaliseOperator(tableRow(parentMd, 'Operator'));
        if (!mine) need('has no Operator row to compare with the parent\'s');
        else if (mine === theirs) need(`its Operator "${mine}" is the parent proposal's Operator; an independent reproduction comes from an operator outside the author's control (brief test rule 1). Declare controlled-result`);
      } else if (kind === 'proposal') {
        // already refused above as not a reproduction
      } else need('its parent could not be read, so independence cannot be checked');
      break;
    }
    case 'proof':
      if (!hasAssumptions(md)) need('has no § Assumptions section with at least one listed assumption; a proof holds only within stated assumptions');
      break;
    case 'real-world':
      need('real-world validation is a release receipt (docs/release-policy.md § Public release receipt), not a claim a proposal folder can make; the highest rung a folder supports is proof or independent-reproduction');
      break;
  }
  return hits;
}

export function checkProposalDir(dir, root = REPO_ROOT) {
  if (!fs.existsSync(path.join(dir, 'PROPOSAL.md'))) return [];
  const slug = path.basename(dir);
  const out = [];
  for (const file of fs.readdirSync(dir).filter((n) => n.endsWith('.md')).sort()) {
    const md = fs.readFileSync(path.join(dir, file), 'utf8');
    out.push(...checkDocument({ dir, slug, file, md, root }));
  }
  return out;
}

// REG-09: a decision-log row that quotes a figure and names a proposal folder needs the folder's receipt.
export function checkDecisionLog(root = REPO_ROOT, logPath = path.join(root, 'brief', 'decision-log.md')) {
  if (!fs.existsSync(logPath)) return [];
  const rel = path.relative(root, logPath).replace(/\\/g, '/');
  const hits = [];
  const lines = fs.readFileSync(logPath, 'utf8').split('\n');
  const receiptCache = new Map();
  const folderHasReceipt = (slug) => {
    if (receiptCache.has(slug)) return receiptCache.get(slug);
    const dir = path.join(root, 'proposals', slug);
    let ok = null; // null: no such folder
    if (fs.existsSync(path.join(dir, 'PROPOSAL.md'))) ok = fs.readdirSync(dir).filter((n) => n.endsWith('.md')).some((n) => hasReceiptTable(fs.readFileSync(path.join(dir, n), 'utf8')));
    receiptCache.set(slug, ok);
    return ok;
  };
  lines.forEach((ln, i) => {
    if (!/^\|\s*\d{4}-\d{2}-\d{2}\s*\|/.test(ln)) return;
    const slugs = [...new Set([...ln.matchAll(/proposals\/([a-z0-9][a-z0-9-]*)/gi)].map((m) => m[1].toLowerCase()))];
    if (!slugs.length) return;
    const fig = ln.match(FIGURE);
    if (!fig) return;
    for (const slug of slugs) {
      const ok = folderHasReceipt(slug);
      if (ok === true) continue;
      hits.push({ file: rel, line: i + 1, rule: 'REG-09', message: ok === null
        ? `row of ${ln.slice(2, 12)} quotes a figure from \`proposals/${slug}\`, which is not a proposal folder in this repository`
        : `row of ${ln.slice(2, 12)} quotes a figure from \`proposals/${slug}\`, whose folder holds no receipt table (§ Results / § Result / § Receipt); results outrank prose, so the receipt lands first and the row cites it`, text: fig[0] });
    }
  });
  return hits;
}

export function checkAll(root = REPO_ROOT, only) {
  const base = path.join(root, 'proposals');
  const dirs = only ? [path.resolve(only)] : (fs.existsSync(base) ? fs.readdirSync(base).map((n) => path.join(base, n)).filter((p) => fs.statSync(p).isDirectory()) : []);
  const hits = dirs.flatMap((d) => checkProposalDir(d, root));
  if (!only) hits.push(...checkDecisionLog(root));
  return { dirs: dirs.length, hits };
}

function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  if (args.length > 1) { console.error('usage: check-evidence.mjs [proposals/<slug>] [--json]'); return 2; }
  if (args[0] && !fs.existsSync(args[0])) { console.error(`check-evidence: no such folder ${args[0]}`); return 2; }
  const { dirs, hits } = checkAll(REPO_ROOT, args[0]);
  if (json) console.log(JSON.stringify({ proposals: dirs, hits }, null, 2));
  else {
    for (const h of hits) console.log(`${h.file}:${h.line}: ${h.rule} ${h.message} · «${h.text}»`);
    console.log(hits.length
      ? `check-evidence: ${hits.length} hit${hits.length === 1 ? '' : 's'} in ${dirs} proposal folder${dirs === 1 ? '' : 's'}. A document declares the rung its folder supports, never a higher one; a decision cites a receipt, not prose.`
      : `check-evidence: clean (${dirs} proposal folder${dirs === 1 ? '' : 's'}${args[0] ? '' : ', decision log read'}).`);
  }
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
