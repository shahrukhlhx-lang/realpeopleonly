#!/usr/bin/env node
// Proposal intake check for the realpeopleonly public repository. Node built-ins only.
//
// Registry rule REG-06: a method submission addressed to `participation.reply.v1` whose declared
// inputs, fixtures or method text name a field outside the claim's evidence scope is rejected at
// intake with the field named. The evidence scope is the one `proposals/TEMPLATE.md` § Inputs
// states: a method MAY receive, per action, whole-action durations between named events,
// small-integer counts of whole events, one acknowledgement, and the rule version and threshold
// set, at most five integer measurements per action. It MAY NOT receive per-key, per-character or
// per-event timings or intervals, pointer, cursor, scroll or touch traces, sensor readings, the
// words of the reply or any other text, device, browser, account or network identifiers, or
// anything from a previous action, another app or another person. A proposal that needs one of
// those is a new claim version, not a revision of v1: it changes its "Claim addressed" row and
// this check steps aside (the registry's Biometric flag and the release policy take over).
//
// What is read, per proposals/<slug>/:
//   PROPOSAL.md    the "Claim addressed" and "Type" rows; every `backticked_name` in § Inputs is a
//                  declared input (a fixture-only field is declared there too, as the template asks);
//                  § Inputs and § Method prose, sentence by sentence.
//   *.md           § Inputs and § Method of a critique or reproduction may declare extra fixture
//                  fields the same way (a critique's `why` note, for example).
//   fixtures/*.json  every key of every case object must be a declared input or case metadata
//                  (id, group, label, participant, expected, note); a key naming a forbidden
//                  field fails by name, and a value that is a list of numbers is a per-event
//                  series and fails whatever it is called.
//
// A sentence that names a forbidden kind passes only when the sentence denies it BEFORE the
// term ("No text, keystrokes or cursor positions leave the device"; "the rule does not read the
// pointer"). "We record keystroke timings, not text" fails: the denial comes after. Reword, or
// declare the field and let the by-name rule say what is wrong with it.
//
//   node scripts/check-proposals.mjs                     every proposals/*/ folder
//   node scripts/check-proposals.mjs proposals/<slug>    one folder
//   node scripts/check-proposals.mjs --json
//
// Exit 0 when clean, 1 on any hit, 2 on usage error. Every hit prints file:line: REG-06 message.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');

export const CLAIM_V1 = 'participation.reply.v1';
export const MEASUREMENT_CEILING = 5;

// Case metadata a fixture may carry without declaring it: labels about the fictional case, never inputs.
export const FIXTURE_METADATA = new Set(['id', 'group', 'label', 'participant', 'expected', 'note', 'notes', 'cases']);

// Declared names that are not measurements: the acknowledgement, the rule version, the threshold set.
export const NOT_A_MEASUREMENT = /version|threshold|(^|_)ack(nowledg\w*)?$/i;

// Field NAMES outside the scope, by the kind they belong to. Checked on declared inputs and fixture keys.
export const FORBIDDEN_FIELD_NAMES = [
  { kind: 'per-key, per-character or per-event timing', re: /key(stroke|_?down|_?up|_?press|_?hold)?s?(_|$)|dwell|flight|inter_?(key|char|stroke|event)|per_?(key|char|event)|char(acter)?s?_|interval|rhythm|cadence|typing|stroke/i },
  { kind: 'pointer, cursor, scroll or touch trace', re: /cursor|pointer|mouse|scroll|swipe|touch|gesture|trajector|trace|path_?(x|y)|coords?|position/i },
  { kind: 'sensor reading', re: /accel|gyro|motion|orientation|camera|photo|image|video|microphone|^mic_|audio|voice|sensor|ambient|battery/i },
  { kind: 'text of the reply or other text', re: /^text$|_text$|text_|^body$|content|words|message|^reply$|reply_(text|body)|draft|transcript|snippet/i },
  { kind: 'device, browser, account or network identifier', re: /device|browser|user_?agent|^ua$|fingerprint|canvas|webgl|^ip$|ip_?addr|^addr|account|user_?(id|name)|^uid$|session_?id|cookie|email|phone|handle|^name$|locale$|timezone|screen|platform|os_|hardware/i },
  { kind: 'another action, app or person', re: /previous|prior|history|last_|cross_|other_|peer|friend|contact|app_?id|site|origin|referr?er/i },
];

// Forbidden kinds as they appear in PROSE (§ Inputs and § Method). Matched per sentence.
export const FORBIDDEN_TERMS = [
  { kind: 'per-key, per-character or per-event timing', re: /\b(?:key-?strokes?|key(?:down|up)\b|per[- ]key|per[- ]character|per[- ]event|inter-?key|inter-?character|dwell[- ]times?|flight[- ]times?|hold[- ]times?|typing (?:rhythm|cadence|speed|dynamics)|keystroke dynamics|timing (?:of|between) (?:each|every|individual) (?:key|character|event))\b/i },
  { kind: 'pointer, cursor, scroll or touch trace', re: /\b(?:cursor|pointer|mouse(?: movements?| paths?| traces?)?|scroll(?:ing)?(?: positions?| events?| traces?)?|touch(?: traces?| events?| points?)|swipes?|gestures?|trajector(?:y|ies))\b/i },
  { kind: 'sensor reading', re: /\b(?:accelerometer|gyroscope|motion (?:sensors?|data|readings?)|camera|microphone|sensor (?:readings?|data))\b/i },
  { kind: 'text of the reply or other text', re: /\b(?:words of the reply|text of the reply|reply(?:'s)? text|the text itself|message body|reply body|the words (?:typed|written|entered)|content of the reply)\b/i },
  { kind: 'device, browser, account or network identifier', re: /\b(?:device (?:id|identifiers?|fingerprints?)|browser (?:fingerprints?|identifiers?)|user[- ]agent|ip address(?:es)?|account (?:id|identifiers?|names?)|user ?ids?|cookies?|canvas fingerprint(?:ing)?)\b/i },
  { kind: 'another action, app or person', re: /\b(?:previous (?:actions?|replies|replies|checks?|sessions?)|earlier (?:actions?|replies)|other (?:apps?|sites?|people|persons?|users?)|another (?:app|site|person|user)|across (?:apps|sites|sessions|actions|replies))\b/i },
];
// A denial that precedes the term in the same sentence lifts the hit.
const DENIAL = /\b(?:no|not|never|nothing|none|without|neither|nor|excluded|exclude|excludes|outside|refuse|refuses|rejected|rejects|forbid|forbids|forbidden|may not|must not|cannot|does not|do not|is not|are not|leaves? out|kept out|stays? out)\b/i;

export function splitSentences(text) {
  // A clause after a semicolon is its own sentence: a denial in one clause does not cover the next.
  return text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z`*("'0-9])|(?<=;)\s+/).map((s) => s.trim()).filter(Boolean);
}

export function tableRow(md, field) {
  const re = new RegExp(`^\\|\\s*${field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\|\\s*(.*?)\\s*\\|\\s*$`, 'im');
  const m = md.match(re);
  return m ? m[1].trim() : null;
}

// Returns { [sectionName]: { text, line } } for every "## " heading.
export function sections(md) {
  const out = {};
  const lines = md.split('\n');
  let cur = null;
  lines.forEach((ln, i) => {
    const h = ln.match(/^##\s+(.+?)\s*$/);
    if (h) { cur = h[1].toLowerCase(); out[cur] = { text: '', line: i + 1, lines: [] }; return; }
    if (cur) { out[cur].text += ln + '\n'; out[cur].lines.push({ n: i + 1, s: ln }); }
  });
  return out;
}

export function declaredNames(sectionText) {
  const names = new Set();
  for (const m of sectionText.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)`/g)) names.add(m[1]);
  return names;
}

export function forbiddenName(name) {
  const hit = FORBIDDEN_FIELD_NAMES.find((f) => f.re.test(name));
  return hit ? hit.kind : null;
}

export function isMeasurement(name) { return !NOT_A_MEASUREMENT.test(name); }

// Prose: § Inputs and § Method of a PROPOSAL.md. Returns hits with the sentence.
export function checkProse(md) {
  const hits = [];
  const secs = sections(md);
  for (const name of ['inputs', 'method']) {
    const sec = secs[name];
    if (!sec) continue;
    for (const { n, s } of sec.lines) {
      for (const sentence of splitSentences(s)) {
        for (const term of FORBIDDEN_TERMS) {
          const m = sentence.match(term.re);
          if (!m) continue;
          const before = sentence.slice(0, m.index);
          if (DENIAL.test(before)) continue;
          hits.push({ line: n, message: `§ ${name[0].toUpperCase() + name.slice(1)} names a ${term.kind} without denying it first; outside the ${CLAIM_V1} evidence scope`, text: m[0] });
          break;
        }
      }
    }
  }
  return hits;
}

// Declared inputs: by-name rule and the ceiling.
export function checkDeclared(md) {
  const hits = [];
  const secs = sections(md);
  const inputs = secs.inputs;
  if (!inputs) return { hits: [{ line: 1, message: 'no § Inputs section; a method proposal declares its inputs there', text: 'Inputs' }], declared: new Set() };
  const declared = declaredNames(inputs.text);
  const lineOf = (name) => (inputs.lines.find((l) => l.s.includes('`' + name + '`')) || { n: inputs.line }).n;
  for (const name of declared) {
    const kind = forbiddenName(name);
    if (kind) hits.push({ line: lineOf(name), message: `declared input is a ${kind}; outside the ${CLAIM_V1} evidence scope (a method that needs it is a new claim version)`, text: name });
  }
  const measurements = [...declared].filter(isMeasurement);
  if (measurements.length > MEASUREMENT_CEILING) {
    hits.push({ line: inputs.line, message: `${measurements.length} measurements declared per action (fixture-only fields count); the ceiling is ${MEASUREMENT_CEILING}`, text: measurements.join(', ') });
  }
  return { hits, declared };
}

function caseObjects(json) {
  if (Array.isArray(json)) return json.filter((x) => x && typeof x === 'object');
  if (json && typeof json === 'object') {
    const arr = Object.values(json).find((v) => Array.isArray(v) && v.some((x) => x && typeof x === 'object'));
    return arr ? arr.filter((x) => x && typeof x === 'object') : [];
  }
  return [];
}

// Fixture: every key of every case is declared or metadata; no forbidden name; no numeric series.
export function checkFixture(json, declared) {
  const hits = [];
  const seen = new Set();
  for (const c of caseObjects(json)) {
    for (const [k, v] of Object.entries(c)) {
      if (seen.has(k)) continue;
      seen.add(k);
      if (Array.isArray(v) && v.length && v.every((x) => typeof x === 'number' || (x && typeof x === 'object'))) {
        hits.push({ message: 'fixture field is a series of values per action (per-event timings or a trace); outside the evidence scope whatever its name', text: k });
        continue;
      }
      const kind = forbiddenName(k);
      if (kind && !FIXTURE_METADATA.has(k)) { hits.push({ message: `fixture field is a ${kind}; outside the ${CLAIM_V1} evidence scope`, text: k }); continue; }
      if (!declared.has(k) && !FIXTURE_METADATA.has(k)) hits.push({ message: 'fixture field is not declared in § Inputs (a field the rule does not read is declared as fixture-only and counts against the ceiling)', text: k });
    }
  }
  return hits;
}

export function checkProposalDir(dir, root = REPO_ROOT) {
  const rel = (p) => path.relative(root, p).replace(/\\/g, '/');
  const out = [];
  const proposalPath = path.join(dir, 'PROPOSAL.md');
  if (!fs.existsSync(proposalPath)) return out; // nothing to check; the template's presence rule is the maintainers'
  const md = fs.readFileSync(proposalPath, 'utf8');
  const claim = tableRow(md, 'Claim addressed') || '';
  const type = (tableRow(md, 'Type') || '').toLowerCase();
  if (!claim.includes(CLAIM_V1)) return out; // another claim version: REG-06 does not apply
  const isMethod = /\bmethod\b|\brevision\b/.test(type);
  let declared = new Set();
  if (isMethod) {
    const d = checkDeclared(md);
    declared = d.declared;
    out.push(...d.hits.map((h) => ({ file: rel(proposalPath), ...h })));
    out.push(...checkProse(md).map((h) => ({ file: rel(proposalPath), ...h })));
  } else {
    declared = declaredNames((sections(md).inputs || { text: '' }).text);
  }
  // Sibling critiques and reproductions may declare fixture fields in their § Inputs or § Method.
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.md') && n !== 'PROPOSAL.md')) {
    const s = sections(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const name of ['inputs', 'method']) if (s[name]) for (const n of declaredNames(s[name].text)) declared.add(n);
  }
  for (const name of declared) {
    const kind = forbiddenName(name);
    if (kind && !isMethod) out.push({ file: rel(proposalPath), line: 1, message: `declared field is a ${kind}; outside the ${CLAIM_V1} evidence scope`, text: name });
  }
  const fixDir = path.join(dir, 'fixtures');
  if (fs.existsSync(fixDir)) {
    for (const f of fs.readdirSync(fixDir).filter((n) => n.endsWith('.json'))) {
      const p = path.join(fixDir, f);
      let json;
      try { json = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { out.push({ file: rel(p), line: 1, message: `fixture is not valid JSON (${e.message})`, text: f }); continue; }
      out.push(...checkFixture(json, declared).map((h) => ({ file: rel(p), line: 1, ...h })));
    }
  }
  return out;
}

export function checkAll(root = REPO_ROOT, only) {
  const base = path.join(root, 'proposals');
  const dirs = only ? [path.resolve(only)] : fs.readdirSync(base).map((n) => path.join(base, n)).filter((p) => fs.statSync(p).isDirectory());
  return { dirs: dirs.length, hits: dirs.flatMap((d) => checkProposalDir(d, root)) };
}

function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  if (args.length > 1) { console.error('usage: check-proposals.mjs [proposals/<slug>] [--json]'); return 2; }
  if (args[0] && !fs.existsSync(args[0])) { console.error(`check-proposals: no such folder ${args[0]}`); return 2; }
  const { dirs, hits } = checkAll(REPO_ROOT, args[0]);
  if (json) console.log(JSON.stringify({ proposals: dirs, hits }, null, 2));
  else {
    for (const h of hits) console.log(`${h.file}:${h.line}: REG-06 ${h.message} · «${h.text}»`);
    console.log(hits.length
      ? `check-proposals: ${hits.length} hit${hits.length === 1 ? '' : 's'} in ${dirs} proposal folder${dirs === 1 ? '' : 's'}. A field outside the ${CLAIM_V1} evidence scope is not a revision of v1: change the "Claim addressed" row to a new claim version, or remove the field.`
      : `check-proposals: clean (${dirs} proposal folder${dirs === 1 ? '' : 's'}).`);
  }
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
