#!/usr/bin/env node
// Public-leak gate for the realpeopleonly public repository. Node built-ins only.
//
// Everything in this tree is published. This script refuses content that belongs to
// the private working pack: internal quotes, tracking ids, internal role names, private
// paths, unpublished contact details and secrets, and it refuses files whose PATH is
// not on the list of what may exist here at all. Rules PUB-00..PUB-07 are defined in
// the project's test plan; the hand-approved exceptions live in PUBLIC_ALLOWLIST.
//
//   node scripts/check-public.mjs                 whole tracked tree (git ls-files)
//   node scripts/check-public.mjs --staged        what is about to be committed (pre-commit hook)
//   node scripts/check-public.mjs --paths a b c   named files, as they are on disk
//   node scripts/check-public.mjs --json          machine-readable hits
//
// Exit 0 when clean, 1 on any hit, 2 on usage error. Every hit prints file:line: RULE message.
// Other tools may import { RULES, checkText, checkPath, loadAllowlist } and run the same
// patterns over a file before it is copied into this repository.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');

// ---------------------------------------------------------------- PUB-00 · paths
// What may exist in the public repository. Anything else fails on the path alone,
// before anyone reads the content. Globs: * within a segment, ** across segments.
export const ALLOWED_PATHS = [
  'README.md', 'LICENSE', 'NOTICE', 'CONTRIBUTING.md', 'SECURITY.md', 'TRADEMARKS.md',
  'CODE_OF_CONDUCT.md', 'PUBLIC_ALLOWLIST', '.gitignore', '.gitattributes', '.editorconfig',
  'package.json', 'package-lock.json',
  '.github/**',
  'problem.md',
  'brief/**',
  'docs/release-policy.md', 'docs/agent-mandate.md',   // docs/ is a closed list: the release policy and the public mandate text only
  'proposals/**',
  'registry/**',
  'participants/**',
  'agents/manifest.json', 'agents/README.md', 'agents/schemas/**',
  'evaluation/**',
  'attempts/README.md', 'attempts/*/*.md', 'attempts/*/*.py',   // plans, results and programs only: no data file may enter
  'attempts/who-switched/printed-2026-12-29.txt',   // the page the count printed, counts under 10 hidden: this one file, no other .txt
  ...['agents', 'browser', 'compare', 'count-claude', 'count-codex', 'fill', 'forms', 'limits', 'look', 'made-up', 'order', 'readers', 'records', 'robots', 'run', 'test-claude', 'test-codex'].map((f) => `attempts/human-only-rule/${f}.mjs`),   // the programs of try 2, by name: no record of a run
  'scripts/**',
  'src/**', 'test/**', 'fixtures/**',
];

// Names and folders from the private pack that may never appear, whatever the folder.
// A segment match anywhere in the path fails; the deny list beats the allow list.
export const DENIED_SEGMENTS = [
  'prd.md', 'BOARD.md', 'HARNESS.md', 'owner-decisions.md', 'test-plan.md', 'design.md',
  'devils-advocate.md', 'sales-plan.md', 'marketing-plan.md', 'legal-finance-plan.md',
  'hosting-devops.md', 'disciplined-entrepreneurship.md', 'agents-and-humans.md', 'brand.md',
  'economics.xlsx',
  'legal', 'plans', 'queue', 'sales', 'marketing', 'brand', 'harness', 'dns', 'scholar', 'research',
  'notion-export', 'rpo-harness',
];
export const DENIED_PATTERNS = [
  /(^|\/)_intent_[^/]*\.md$/,          // live intent files
  /(^|\/)\.env(\.|$)/,                 // environment files
  /\.(pem|key|p12|pfx|zip|sqlite|db)$/i,
  /(^|\/)agents\/(?!manifest\.json$|README\.md$|schemas\/)[^/]+\.md$/, // lane personas
];

// ------------------------------------------------------- PUB-01..07 · content rules
// Each rule: id, what it catches, and the patterns. A hit is a line that matches any
// pattern and is not lifted by an allowlist entry for that rule and path.
export const RULES = [
  {
    id: 'PUB-01', name: 'verbatim private quote or chat/terminal provenance',
    patterns: [
      /\*[“"][^”"\n]{12,}[”"]\*/,                                   // italic chat-style quote
      /\b(?:founder|operator|he|she|Shahrukh)\b[^\n“"]{0,60}:\s*\*?[“"]/i, // "the founder, 23 Dec: “…”"
      /\b(?:founder|Shahrukh)\b[^\n]{0,40}\b(?:said|says|wrote|writes|told)\b/i,
      /\bwhatsapp\b/i,
      /\b(?:sales|product|coach|private|founder'?s?|lane|coordinator) terminal\b/i,
      /\brelayed from\b/i,
      /\bsession (?:id|transcript|journal)\b/i,
    ],
  },
  {
    id: 'PUB-02', name: 'internal tracking id (board, objection register, harness tick)',
    patterns: [/\bB-\d{3}[a-z]?\b/, /\bDA-\d{2}\b/, /\bT-\d{3}\b/, /\btick T-/i],
  },
  {
    id: 'PUB-03', name: 'internal lane, terminal or harness name',
    patterns: [
      // Internal lane names only. A model id (claude-fable-5-1, claude-opus-4-1) is required in
      // the Agent trailer and the proposal's "Agent and version" row, so it must pass here.
      /\bclaude-(?:product|sales|marketing|test|ui|hosting-devops|legal-finance|branding|research|devils-advocate|scholar|harness|coordinator|coach|lawyer)\b/i,
      /\b`?(?:product|sales|marketing|test|ui|hosting-devops|legal-finance|branding|research|devils-advocate|scholar|harness|coordinator|coach)`? lane\b/i,
      /\b(?:the|a|an|every|each|another|new|other|per|all|own|its|his|your|this|that|those|these|two|three|both) lanes?\b/i,
      /\blanes? (?:owns?|posts?|repl(?:y|ies)|files?|reports?|profiles?)\b/i,
      // "harness" alone is an evaluation word (the release policy's test harness) and passes;
      // only the internal process is caught: what it does to lanes, its ticks, its folder.
      /\bharness ticks?\b/i, /\brpo-harness\b/, /\bthe harness (?:pauses|dispatch(?:es|ed)?|posts|replies|flags|waits|prompts?|lane|run)\b/i,
      /\b(?:board|tick|watch|commit)\.(?:mjs|sh)\b/,
    ],
  },
  {
    id: 'PUB-04', name: 'private path',
    patterns: [
      /amir-app/, /docs\/realpeopleonly/, /plans\/queue/, /~\/Projects/, /\/Users\/[a-z]/i,
      /scripts\/rpo-harness/, /_intent_/, /notion-export/, /rpo-term/, /realpeopleonly-site/,
    ],
  },
  {
    id: 'PUB-05', name: 'email address other than the published contact',
    patterns: [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
    // domains that are published or synthetic; anything else is a hit
    exempt: (m) => /@(?:[a-z0-9-]+\.)*(?:realpeopleonly\.com|realhumansonly\.fyi|users\.noreply\.github\.com|example\.(?:com|org|net|test))$/i.test(m),
  },
  {
    id: 'PUB-06', name: 'phone number',
    patterns: [
      /(?<![\w./-])\+\d{1,3}[\s().-]*\d{1,4}[\s().-]*\d{2,4}[\s().-]*\d{3,4}(?:[\s.-]*\d{2,4})?(?![\w-])/,
      /(?<![\w./-])0\d{1,2}[\s-]?\d{3}[\s-]?\d{4}(?![\w-])/,           // local 0xx xxx xxxx
      /(?<![\w./-])\d{3}[-.\s]\d{3}[-.\s]\d{4}(?![\w-])/,
    ],
  },
  {
    id: 'PUB-07', name: 'secret or credential',
    patterns: [
      /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
      /\bgh[pousr]_[A-Za-z0-9]{20,}\b/, /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
      /\bAKIA[0-9A-Z]{16}\b/, /\bsk-[A-Za-z0-9_-]{20,}\b/, /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
      /\bAIza[0-9A-Za-z_-]{35}\b/, /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/,
      /\b(?:api[_-]?key|secret|token|password|passwd|private[_-]?key)\b\s*[:=]\s*['"]?[A-Za-z0-9_\-/+=]{16,}/i,
    ],
  },
];

// Files whose content is the rule text itself; path-checked, never content-scanned.
const CONTENT_EXEMPT = new Set(['scripts/check-public.mjs', 'PUBLIC_ALLOWLIST', 'test/check-public.test.mjs']);

// ------------------------------------------------------------------- allowlist
// PUBLIC_ALLOWLIST lines:  <RULE-ID> <path-glob> <"substring"|/regex/>   # reason
// An entry lifts a hit when the rule id matches, the path matches the glob and the
// hit's line contains the substring (or matches the regex). Blank lines and # are ignored.
export function loadAllowlist(file = path.join(REPO_ROOT, 'PUBLIC_ALLOWLIST')) {
  if (!fs.existsSync(file)) return [];
  const out = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((raw, i) => {
    const line = raw.replace(/\s#.*$/, '').trim();
    if (!line || line.startsWith('#')) return;
    const m = line.match(/^(PUB-\d{2})\s+(\S+)\s+(?:"((?:[^"\\]|\\.)*)"|\/((?:[^/\\]|\\.)+)\/)$/);
    if (!m) { console.error(`PUBLIC_ALLOWLIST:${i + 1}: cannot parse: ${raw}`); process.exitCode = 2; return; }
    out.push({ id: m[1], glob: m[2], test: m[3] !== undefined ? (s) => s.includes(m[3]) : (s) => new RegExp(m[4]).test(s), line: i + 1 });
  });
  return out;
}

export function globToRegExp(glob) {
  const re = glob.split('**').map((part) => part.split('*').map((s) => s.replace(/[.+^${}()|[\]\\?]/g, '\\$&')).join('[^/]*')).join('.*');
  return new RegExp(`^${re}$`);
}
const matchesGlob = (glob, p) => globToRegExp(glob).test(p);

// ------------------------------------------------------------------- checks
export function checkPath(relPath) {
  const p = relPath.replace(/\\/g, '/').replace(/^\.\//, '');
  const segs = p.split('/');
  const denied = DENIED_SEGMENTS.find((d) => segs.includes(d)) || DENIED_PATTERNS.find((re) => re.test(p));
  if (denied) return { id: 'PUB-00', line: 0, message: `private-pack name in path (${typeof denied === 'string' ? denied : denied.source}); never published`, text: p };
  if (!ALLOWED_PATHS.some((g) => matchesGlob(g, p))) return { id: 'PUB-00', line: 0, message: 'path is not on the public allowlist (scripts/check-public.mjs ALLOWED_PATHS)', text: p };
  return null;
}

export function checkText(relPath, text, allowlist = []) {
  const hits = [];
  if (CONTENT_EXEMPT.has(relPath)) return hits;
  if (text.includes('\0')) return hits; // binary: path rule only
  const lines = text.split('\n');
  for (const rule of RULES) {
    lines.forEach((line, i) => {
      for (const re of rule.patterns) {
        const m = line.match(re);
        if (!m) continue;
        if (rule.exempt && rule.exempt(m[0])) continue;
        if (allowlist.some((a) => a.id === rule.id && matchesGlob(a.glob, relPath) && a.test(line))) continue;
        hits.push({ id: rule.id, line: i + 1, message: rule.name, text: m[0].length > 90 ? m[0].slice(0, 87) + '…' : m[0] });
        break; // one hit per rule per line
      }
    });
  }
  return hits;
}

export function checkFile(relPath, readText, allowlist) {
  const out = [];
  const pathHit = checkPath(relPath);
  if (pathHit) out.push(pathHit);
  const text = readText();
  if (text !== null) out.push(...checkText(relPath, text, allowlist));
  return out.map((h) => ({ file: relPath, ...h }));
}

// ------------------------------------------------------------------- main
function git(args) { return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }); }

function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  let files; // [{ rel, read }]
  if (args[0] === '--staged') {
    const names = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']).split('\0').filter(Boolean);
    files = names.map((rel) => ({ rel, read: () => { try { return git(['show', `:${rel}`]); } catch { return null; } } }));
  } else if (args[0] === '--paths') {
    files = args.slice(1).map((p) => {
      const abs = path.resolve(p);
      const rel = path.relative(REPO_ROOT, abs).replace(/\\/g, '/');
      return { rel: rel.startsWith('..') ? p : rel, read: () => (fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null) };
    });
    if (!files.length) { console.error('usage: check-public.mjs --paths <file>...'); return 2; }
  } else if (args.length === 0) {
    const names = git(['ls-files', '-z']).split('\0').filter(Boolean);
    files = names.map((rel) => ({ rel, read: () => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8') }));
  } else {
    console.error('usage: check-public.mjs [--staged | --paths <file>...] [--json]'); return 2;
  }
  const allowlist = loadAllowlist();
  if (process.exitCode === 2) return 2;
  const hits = files.flatMap((f) => checkFile(f.rel, f.read, allowlist));
  if (json) console.log(JSON.stringify({ files: files.length, hits }, null, 2));
  else {
    for (const h of hits) console.log(`${h.file}:${h.line}: ${h.id} ${h.message} · «${h.text}»`);
    console.log(hits.length ? `check-public: ${hits.length} hit${hits.length === 1 ? '' : 's'} in ${files.length} files. Fix the text, or add a hand-judged exception to PUBLIC_ALLOWLIST with a reason.` : `check-public: clean (${files.length} files).`);
  }
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
