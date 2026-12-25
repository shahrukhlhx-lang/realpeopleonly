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
//     controlled-result          fixtures/*.json, a receipt table under § Results, § Result or § Receipt, AND a
//                                receipts/*.receipt.json whose suite is frozen and versioned (brief 0.5, release
//                                policy 1.5): a run on fixtures the proposal, critique or reproduction brought
//                                along is implementation, whoever ran it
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
// The four registries (PRD 5.0 §5a). Each row is one file registry/<kind>/<id>.md, kind one of
//   failures, hypotheses, contradictions, open-problems, with a Field | Value table. A row is checked
//   by the same three rules:
//   REG-07  `rung` names a rung of the ladder, never real-world, and never above what the row cites:
//           argument-with-assumptions and proof need an `assumptions` field or § Assumptions list;
//           implementation needs a cited proposal folder holding an executable; controlled-result needs
//           a cited receipt from a run against a named, frozen suite (any other receipt, and a cited
//           document with a receipt table, lends implementation); independent-reproduction needs a cited REPRODUCTION-*.md that itself passes
//           at that rung. A cited registry row lends its own declared rung (it is checked on its own).
//   REG-08  the common fields id, date, author, rung, bears_on, lineage, status, next are present and
//           not empty (`next` is never `none`); id is <kind>-<yyyy-mm-dd>-<slug> and the file is <id>.md;
//           status is one of the kind's words or `retired`; the kind's own fields are present; lineage is
//           `none` or cites a path; every repository path the row cites exists. A registry kept as one
//           file (registry/hypotheses.md) is refused: §5a keeps one row per file so each row carries its
//           own lineage, rung and next, and so it is a counted action in the ledger.
//   REG-09  a hypothesis at `supported` or `refuted` cites a receipt, a failure row or a reproduction,
//           never prose alone; `under_test` cites a proposal; a contradiction `resolved` and an open
//           problem `answered` cite what settled it; a failure `salvaged` is cited by a later row or
//           proposal; `superseded` cites the receipt of a run
//           against a frozen suite: a fixed set of cases a successor has already seen does not reverse a
//           failure, because moving one constant past those cases would.
//
//   node scripts/check-evidence.mjs                  every proposals/*/ folder, the four registries and the decision log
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

// True for a receipt file (evaluation/evaluate.mjs) that records a run against a named, frozen, versioned suite.
// The field is what the receipt says; that it says so truthfully is the receipt workflow's check, not this one.
export function isFrozenReceipt(file) {
  if (!file.endsWith('.receipt.json')) return false;
  let r; try { r = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return false; }
  return r?.suite?.frozen === true && [r.suite.id, r.suite.version].every((v) => typeof v === 'string' && v.trim() !== '');
}

export function folderSupports(dir) {
  const files = listFiles(dir);
  const fixtures = files.filter((f) => path.basename(path.dirname(f)) === 'fixtures' && f.endsWith('.json'));
  const executables = files.filter((f) => EXECUTABLE.test(f));
  const frozen = listFiles(path.join(dir, 'receipts')).filter(isFrozenReceipt);
  return { fixtures, executables, frozen };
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
  const FROZEN = 'the folder has no receipts/*.receipt.json from a run against a named, frozen version of the public suite; a run on fixtures the proposal, its critique or its reproduction brought along is implementation (brief 0.5, release policy 1.5)';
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
      if (!support.frozen.length) need(FROZEN);
      break;
    case 'independent-reproduction': {
      if (!isReproduction) need(`only a reproduction (REPRODUCTION-<slug>.md, Type replication) can be one; a ${kind} is not`);
      if (!support.fixtures.length) need('the folder has no fixtures/*.json; a reproduction re-runs the parent\'s fixtures');
      if (!hasReceiptTable(md)) need('the document has no receipt: a table under § Results, § Result or § Receipt with the figures the run produced');
      if (!support.frozen.length) need(FROZEN);
      const affil = tableRow(md, 'Declared affiliations') || '';
      if (/\bnot independent\b/i.test(affil)) need('its own Declared affiliations row says "not independent"; declare a lower rung');
      if (parentMd) {
        const mine = normaliseOperator(tableRow(md, 'Operator'));
        const theirs = normaliseOperator(tableRow(parentMd, 'Operator'));
        if (!mine) need('has no Operator row to compare with the parent\'s');
        else if (mine === theirs) need(`its Operator "${mine}" is the parent proposal's Operator; an independent reproduction comes from an operator outside the author's control (brief test rule 1). Declare a lower rung`);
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


// ---- The four registries (PRD 5.0 §5a) ----

export const REGISTRY_KINDS = {
  failures: {
    prefix: ['failure', 'failures', 'f'],
    fields: ['what_failed', 'expected', 'observed', 'conditions', 'reason', 'salvage'],
    status: ['recorded', 'salvaged', 'superseded'],
  },
  hypotheses: {
    prefix: ['hypothesis', 'hypotheses', 'h'],
    fields: ['statement', 'assumptions', 'would_confirm', 'would_refute', 'test'],
    status: ['open', 'under_test', 'supported', 'refuted', 'withdrawn'],
  },
  contradictions: {
    prefix: ['contradiction', 'contradictions', 'c'],
    fields: ['parties', 'conflict', 'resolution_test', 'resolved_by'],
    status: ['open', 'resolved', 'both_stand'],
  },
  'open-problems': {
    prefix: ['open-problem', 'open-problems', 'op'],
    fields: ['question', 'why_open', 'what_an_answer_looks_like', 'constraints', 'claimed_by'],
    status: ['open', 'in_progress', 'answered', 'dissolved'],
  },
};
export const COMMON_FIELDS = ['id', 'date', 'author', 'rung', 'bears_on', 'lineage', 'status', 'next'];
export const FAILURE_REASONS = ['measured_worse', 'constraint_breached', 'not_reproducible', 'out_of_scope', 'rights', 'unknown'];
// Fields that may be empty-valued by rule: resolved_by until resolved, claimed_by until the queue runs.
const MAY_BE_NONE = new Set(['resolved_by', 'claimed_by', 'test', 'resolution_test', 'salvage', 'lineage']);
const EMPTY = /^(?:|-|—|–|tbd|todo|n\/a|none)$/i;

// A §5a field by its id (`bears_on`) or its spoken form (`Bears on`).
export function rowField(md, name) {
  for (const v of [name, name.replace(/_/g, ' '), name.replace(/_/g, '-')]) {
    const r = tableRow(md, v);
    if (r != null) return r;
  }
  return null;
}
const bare = (raw) => (raw || '').replace(/[`*]/g, ' ').replace(/\s+/g, ' ').trim();

// Repository paths a row cites, repo-relative, without anchors or a trailing commit word. A Markdown link is
// resolved from the citing file, as a reader's click is (`../failures/x.md` from registry/hypotheses/ is
// registry/failures/x.md); a path in prose is read from the repository root. problem.md is the one root-level
// file a row comes from, so it counts in prose too; any other root-level file is cited by a link.
export function citedPaths(text, fromFile = 'registry/kind/row.md') {
  const out = new Set();
  const add = (p) => { const c = p.replace(/\/+$/, ''); if (c && c !== '.') out.add(c); };
  const prose = (text || '').replace(/\]\(\s*<?([^)\s>]+)>?[^)]*\)/g, (_, target) => {
    const t = target.split(/[#?]/)[0];
    if (t && !/^[a-z][a-z0-9+.-]*:/i.test(t) && !t.startsWith('/')) add(path.posix.join(path.posix.dirname(fromFile), t));
    return '] ';
  });
  for (const m of prose.matchAll(/(?:\.\.?\/)*((?:proposals|registry|brief|docs|evaluation|agents|participants)\/[A-Za-z0-9._\/-]*[A-Za-z0-9_\/-])/g)) add(m[1]);
  if (/(?<![A-Za-z0-9._\/-])problem\.md\b/.test(prose)) add('problem.md');
  return [...out];
}

// The highest rung the cited paths support, with the reason, for REG-07 on a row.
export function citedSupport(paths, root) {
  let best = -1; const why = [];
  const lift = (lvl, w) => { const i = LADDER.indexOf(lvl); if (i > best) best = i; why.push(w); };
  for (const p of paths) {
    const abs = path.join(root, p);
    if (!fs.existsSync(abs)) continue;
    const m = p.match(/^proposals\/([a-z0-9][a-z0-9-]*)(?:\/(.*))?$/i);
    if (m) {
      const dir = path.join(root, 'proposals', m[1]);
      const rest = m[2] || '';
      if (/^receipts\//.test(rest) && fs.statSync(abs).isFile()) lift(isFrozenReceipt(abs) ? 'controlled-result' : 'implementation', `${p} is a receipt`);
      const { fixtures, executables, frozen } = folderSupports(dir);
      // The folder lends its support when the row cites the folder, its runner or fixtures; a cited document
      // lends only what that document holds (a proposal's prose is not its receipt).
      const wholeFolder = rest === '' || /^fixtures(\/|$)/.test(rest);
      if (wholeFolder && executables.length) lift('implementation', `proposals/${m[1]} holds an executable`);
      if (rest === '' && frozen.length) lift('controlled-result', `proposals/${m[1]} holds a receipt against a frozen suite`);
      if (/^[^/]+\.md$/i.test(rest) && fixtures.length && hasReceiptTable(fs.readFileSync(abs, 'utf8'))) lift('implementation', `${p} holds a receipt table`);
      if (/^REPRODUCTION-[^/]+\.md$/i.test(rest)) {
        const md = fs.readFileSync(abs, 'utf8');
        if (evidenceLevel(md).level === 'independent-reproduction' && !checkDocument({ dir, slug: m[1], file: rest, md, root }).length) lift('independent-reproduction', `${p} passes as an independent reproduction`);
      }
      continue;
    }
    const r = p.match(/^registry\/([a-z-]+)\/([^/]+)\.md$/);
    if (r && REGISTRY_KINDS[r[1]] && r[2] !== 'README') {
      const lvl = bare(rowField(fs.readFileSync(abs, 'utf8'), 'rung')).split(' ')[0].toLowerCase();
      if (LADDER.includes(lvl) && lvl !== 'real-world') lift(lvl, `${p} stands at ${lvl}`);
    }
  }
  return { level: best < 0 ? null : LADDER[best], index: best, why };
}

function mentions(root, id, exceptFile) {
  const roots = [path.join(root, 'proposals'), path.join(root, 'registry')];
  return roots.flatMap(listFiles).some((f) => f !== exceptFile && f.endsWith('.md') && fs.readFileSync(f, 'utf8').includes(id));
}

export function checkRegistryRow(file, root = REPO_ROOT) {
  const kind = path.basename(path.dirname(file));
  const spec = REGISTRY_KINDS[kind];
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const md = fs.readFileSync(file, 'utf8');
  const hits = [];
  const at = (field) => Math.max(...[field, field.replace(/_/g, ' '), field.replace(/_/g, '-')].map((v) => lineOfRow(md, v)));
  const hit = (rule, field, message, text) => hits.push({ file: rel, line: at(field), rule, message, text: text ?? field });

  // REG-08: the common fields and the kind's own.
  const val = {};
  for (const f of [...COMMON_FIELDS, ...spec.fields]) {
    const raw = rowField(md, f);
    val[f] = raw;
    const rule = f === 'rung' ? 'REG-07' : 'REG-08';
    if (raw == null) { hit(rule, f, `registry row has no \`${f}\` field (PRD 5.0 §5a: ${COMMON_FIELDS.includes(f) ? 'common to every row' : `required on every ${kind} row`})`); continue; }
    const b = bare(raw);
    if (f === 'next' && EMPTY.test(b)) hit('REG-08', f, '`next` is empty or none; it says what the next contributor should do with this row, and is never empty', raw || f);
    else if (b === '' || (EMPTY.test(b) && !MAY_BE_NONE.has(f))) hit(rule, f, `\`${f}\` is empty`, raw || f);
  }
  const id = bare(val.id).split(' ')[0];
  const fileId = path.basename(file, '.md');
  if (id) {
    const m = id.match(/^([a-z-]+)-(\d{4}-\d{2}-\d{2})-([a-z0-9][a-z0-9-]*)$/);
    if (!m || !spec.prefix.includes(m[1])) hit('REG-08', 'id', `id is not <kind>-<yyyy-mm-dd>-<slug> with kind ${spec.prefix[0]} (PRD 5.0 §5a)`, val.id);
    if (id !== fileId) hit('REG-08', 'id', `id "${id}" and the file name "${fileId}.md" differ; the file is <id>.md`, val.id);
  }
  const status = bare(val.status).split(' ')[0].toLowerCase();
  if (val.status != null && status && ![...spec.status, 'retired'].includes(status)) hit('REG-08', 'status', `"${status}" is not a ${kind} status: ${spec.status.join(' · ')} · retired`, val.status);

  // Every cited repository path exists; lineage is none or cites one.
  const all = citedPaths(md, rel);
  for (const p of all) if (p.startsWith('..') || !fs.existsSync(path.join(root, p))) hit('REG-08', 'lineage', `cites \`${p}\`, which is not in this repository`, p);
  if (val.lineage != null && !/^none\b/i.test(bare(val.lineage)) && bare(val.lineage) && !citedPaths(val.lineage, rel).length) hit('REG-08', 'lineage', '`lineage` is neither `none` nor a path to the proposal, run, critique, row or decision-log entry it came from', val.lineage);
  if (kind === 'failures' && val.reason != null) {
    const reason = bare(val.reason).split(' ')[0].toLowerCase().replace(/[.,;:]$/, '');
    if (!FAILURE_REASONS.includes(reason)) hit('REG-08', 'reason', `reason starts with "${reason}", not one of ${FAILURE_REASONS.join(' · ')}`, val.reason);
  }

  // REG-07: the rung against what the row cites.
  const rung = bare(val.rung).split(' ')[0].toLowerCase();
  if (val.rung != null && rung) {
    if (!LADDER.includes(rung)) hit('REG-07', 'rung', `"${rung}" is not a rung of the ladder: ${LADDER.join(' < ')}`, val.rung);
    else {
      const sup = citedSupport(all.filter((p) => p !== rel), root);
      const assumptions = (val.assumptions != null && !EMPTY.test(bare(val.assumptions))) || hasAssumptions(md);
      const need = (what) => hit('REG-07', 'rung', `declares ${rung} but ${what}`, val.rung);
      const atLeast = (lvl) => sup.index >= LADDER.indexOf(lvl);
      if (rung === 'real-world') need('real-world validation is a release receipt, never a registry row\'s claim');
      else if ((rung === 'argument-with-assumptions' || rung === 'proof') && !assumptions && !atLeast(rung)) need('has no `assumptions` field or § Assumptions list');
      else if (rung === 'implementation' && !atLeast('implementation')) need('cites no proposal folder holding an executable');
      else if (rung === 'controlled-result' && !atLeast('controlled-result')) need('cites no receipt of a run against a named, frozen version of the public suite; a run on a folder\'s own fixtures is implementation');
      else if (rung === 'independent-reproduction' && !atLeast('independent-reproduction')) need('cites no REPRODUCTION-*.md that passes at independent-reproduction');
    }
  }

  // REG-09: a status flip cites a run, not prose.
  const cites = (pred) => all.some((p) => fs.existsSync(path.join(root, p)) && pred(p));
  const isReceipt = (p) => /^proposals\/[^/]+\/receipts\/./.test(p);
  const isFailureRow = (p) => /^registry\/failures\/(?!README)[^/]+\.md$/.test(p);
  const isReproduction = (p) => /^proposals\/[^/]+\/REPRODUCTION-[^/]+\.md$/i.test(p);
  if (kind === 'hypotheses' && (status === 'supported' || status === 'refuted') && !cites((p) => isReceipt(p) || isFailureRow(p) || isReproduction(p)))
    hit('REG-09', 'status', `a hypothesis flips to ${status} only on a receipt, a failure row or a reproduction, cited by path; prose does not move it`, val.status);
  if (kind === 'hypotheses' && status === 'under_test' && !cites((p) => p.startsWith('proposals/')))
    hit('REG-09', 'status', 'under_test names the run or proposal that tests it, by path', val.status);
  if (kind === 'contradictions' && status === 'resolved' && !citedPaths(val.resolved_by, rel).length)
    hit('REG-09', 'resolved_by', 'resolved, but `resolved_by` cites no receipt, row or decision by path', val.resolved_by ?? 'resolved_by');
  if (kind === 'open-problems' && status === 'answered' && !all.length)
    hit('REG-09', 'status', 'answered, but the row cites no result by path', val.status);
  if (kind === 'open-problems' && status === 'dissolved' && !all.some((p) => p.startsWith('brief/decision-log')))
    hit('REG-09', 'status', 'dissolved, but the row cites no brief/decision-log.md row that made it moot', val.status);
  if (kind === 'failures' && status === 'superseded' && !cites((p) => isReceipt(p) && isFrozenReceipt(path.join(root, p))))
    hit('REG-09', 'status', 'superseded, but the row cites no receipt of a later run against a frozen suite; a successor that clears a fixed set of cases it has seen has not reversed the failure', val.status);
  if (kind === 'failures' && status === 'salvaged' && id && !mentions(root, id, file))
    hit('REG-09', 'status', `salvaged, but no proposal or registry row cites ${id} in its lineage`, val.status);
  return hits;
}

export function checkRegistries(root = REPO_ROOT) {
  const hits = [];
  let rows = 0;
  for (const kind of Object.keys(REGISTRY_KINDS)) {
    const flat = path.join(root, 'registry', `${kind}.md`);
    if (fs.existsSync(flat)) hits.push({ file: `registry/${kind}.md`, line: 1, rule: 'REG-08', message: `the ${kind} registry is one file; PRD 5.0 §5a keeps one row per file under registry/${kind}/<id>.md with an index registry/${kind}/README.md, so each row carries its own rung, lineage and next and counts as one action`, text: `registry/${kind}.md` });
    const dir = path.join(root, 'registry', kind);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((n) => n.endsWith('.md') && n !== 'README.md').sort();
    if (files.length && !fs.existsSync(path.join(dir, 'README.md'))) hits.push({ file: `registry/${kind}/README.md`, line: 1, rule: 'REG-08', message: `registry/${kind}/ has rows and no index README.md (PRD 5.0 §5a)`, text: 'README.md' });
    for (const n of files) { rows++; hits.push(...checkRegistryRow(path.join(dir, n), root)); }
  }
  return { rows, hits };
}

export function checkAll(root = REPO_ROOT, only) {
  const base = path.join(root, 'proposals');
  const dirs = only ? [path.resolve(only)] : (fs.existsSync(base) ? fs.readdirSync(base).map((n) => path.join(base, n)).filter((p) => fs.statSync(p).isDirectory()) : []);
  const hits = dirs.flatMap((d) => checkProposalDir(d, root));
  let rows = 0;
  if (!only) { const r = checkRegistries(root); rows = r.rows; hits.push(...r.hits); hits.push(...checkDecisionLog(root)); }
  return { dirs: dirs.length, rows, hits };
}

function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  if (args.length > 1) { console.error('usage: check-evidence.mjs [proposals/<slug>] [--json]'); return 2; }
  if (args[0] && !fs.existsSync(args[0])) { console.error(`check-evidence: no such folder ${args[0]}`); return 2; }
  const { dirs, rows, hits } = checkAll(REPO_ROOT, args[0]);
  if (json) console.log(JSON.stringify({ proposals: dirs, registry_rows: rows, hits }, null, 2));
  else {
    for (const h of hits) console.log(`${h.file}:${h.line}: ${h.rule} ${h.message} · «${h.text}»`);
    console.log(hits.length
      ? `check-evidence: ${hits.length} hit${hits.length === 1 ? '' : 's'} in ${dirs} proposal folder${dirs === 1 ? '' : 's'}. A document declares the rung its folder supports, never a higher one; a decision cites a receipt, not prose.`
      : `check-evidence: clean (${dirs} proposal folder${dirs === 1 ? '' : 's'}${args[0] ? '' : `, ${rows} registry row${rows === 1 ? '' : 's'}, decision log read`}).`);
  }
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
