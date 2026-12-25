#!/usr/bin/env node
// Proposal intake check for the realpeopleonly public repository. Node built-ins only.
//
// Rules for every entry (PROPOSAL.md, CRITIQUE-*.md, REPRODUCTION-*.md), whatever its question or type:
//   REG-12  "Claim addressed" names `here-now`, `one-each`, `did-this` or `participation.reply.v1`.
//   REG-13  "Data used" is `made up` or `none`. Three documents older than this row are exempt by name.
//   REG-14  no image, sound, video or archive file in a proposal folder, by name or by content.
//   REG-06  every field of a fixture is declared in § Inputs.
//
// REG-06 also limits what may be measured, for everything addressed to `participation.reply.v1` and for a
// method or revision that names `did-this`, alone or with other questions. A method MAY receive, per action,
// whole-action durations between named events, small-integer counts of whole events, one acknowledgement, and
// the rule version and threshold set, at most five integer measurements per action. It MAY NOT receive
// per-key, per-character or per-event timings or intervals, pointer, cursor, scroll or touch traces, sensor
// readings, the words of the reply or any other text, device, browser, account or network identifiers, or
// anything from a previous action, another app or another person. A method that needs one of those needs a new
// claim version. The limits do not apply to a benchmark, critique or replication for the three questions, or
// to a method for `here-now` or `one-each` alone: those entries are a record, not part of a service. A type
// that cannot be read counts as a method.
//
// What this script cannot know, and a person checks in review: whether made-up data is made up, whether a
// "benchmark" is the author's own method, and whether a live service was tested.
//
// What is read, per proposals/<slug>/:
//   PROPOSAL.md    the "Claim addressed", "Data used" and "Type" rows; every `backticked_name` in § Inputs is a
//                  declared input (a fixture-only field is declared there too, as the template asks);
//                  § Inputs and § Method prose, sentence by sentence.
//   *.md           § Inputs and § Method of a critique or reproduction may declare extra fixture
//                  fields the same way (a critique's `why` note, for example).
//   fixtures/      .json, .jsonl, .csv and .tsv files, in subfolders too, and any fixture run.json names:
//                  every field must be a declared input or case metadata (id, group, label,
//                  participant, expected, note). Where the limits apply, a field naming a forbidden
//                  kind fails by name, and a list of numbers fails as a per-event series.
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
export const QUESTIONS = ['here-now', 'one-each', 'did-this'];
export const MEASUREMENT_CEILING = 5;

// Written before the "Data used" row existed. A new document in the same folder is not exempt.
export const NO_DATA_ROW = new Set(['PROPOSAL.md', 'CRITIQUE-rpo-research.md', 'REPRODUCTION-rpo-research.md'].map((f) => `composed-reply-attestation/${f}`));

const MEDIA_EXT = {
  image: 'png apng jpg jpeg jfif gif webp bmp dib tif tiff heic heif avif jxl jp2 svg svgz ico icns psd raw dng cr2 cr3 nef arw pgm ppm pbm pnm',
  sound: 'wav mp3 m4a aac ogg oga opus flac aif aiff aifc wma amr mid midi caf au',
  video: 'mp4 m4v mov avi mkv webm mpg mpeg mpe 3gp 3g2 wmv flv ogv mts m2ts y4m',
  archive: 'zip tar gz tgz bz2 tbz tbz2 xz txz 7z rar zst lz lz4 lzma z cab iso dmg jar',
};
const MEDIA_BY_EXT = new Map(Object.entries(MEDIA_EXT).flatMap(([kind, list]) => list.split(' ').map((e) => [e, kind])));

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

// The names a "Claim addressed" row holds. A name counts only as a whole: `participation.reply.v10` is not v1.
export function claimsNamed(row) {
  return [...QUESTIONS, CLAIM_V1].filter((name) => new RegExp(`(?<![\\w.-])${name.replace(/\./g, '\\.')}(?![\\w-]|\\.\\w)`, 'i').test(row || ''));
}

// Is this entry a method or a revision? Words in brackets do not count ("replication (of a method)"). A type
// that is missing or unknown counts as a method, so leaving the row out never switches the limits off.
export function isMethodType(row) {
  const words = (row || '').toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[·,;/+&|]|\band\b|\bor\b/).map((p) => (p.match(/[a-z]+/) || [''])[0]).filter(Boolean);
  if (!words.length) return true;
  return words.some((w) => !['benchmark', 'critique', 'replication', 'reproduction'].includes(w));
}

export function dataUsedOk(row) { return /^(made[- ]up|none)$/i.test((row || '').replace(/[`*_"]/g, '').replace(/\.$/, '').trim()); }

// Kind of a media or archive file, by its name or, when the name hides it, by its first bytes.
export function mediaKind(name, head = Buffer.alloc(0)) {
  const byName = MEDIA_BY_EXT.get(path.extname(name).slice(1).toLowerCase());
  if (byName) return byName;
  const at = (i, str) => head.subarray(i, i + str.length).equals(Buffer.from(str, 'latin1'));
  if (at(0, '\x89PNG') || at(0, '\xff\xd8\xff') || at(0, 'GIF8') || at(0, 'II*\0') || at(0, 'MM\0*') || (at(0, 'BM') && at(6, '\0\0\0\0')) || (at(0, 'RIFF') && at(8, 'WEBP'))) return 'image';
  if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)?(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head.toString('utf8'))) return 'image';
  if (at(4, 'ftyp')) return at(8, 'hei') || at(8, 'mif1') || at(8, 'avif') ? 'image' : at(8, 'M4A') ? 'sound' : 'video';
  if (at(0, 'ID3') || at(0, 'OggS') || at(0, 'fLaC') || (at(0, 'RIFF') && at(8, 'WAVE')) || (at(0, 'FORM') && at(8, 'AIF')) || (head[0] === 0xff && [0xfb, 0xf3, 0xf2, 0xf1, 0xf9].includes(head[1]))) return 'sound';
  if (at(0, '\x1aE\xdf\xa3') || (at(0, 'RIFF') && at(8, 'AVI')) || at(0, '\0\0\x01\xba') || at(0, '\0\0\x01\xb3')) return 'video';
  if (at(0, 'PK\x03\x04') || at(0, 'PK\x05\x06') || at(0, '\x1f\x8b') || at(0, 'BZh') || at(0, '\xfd7zXZ') || at(0, '7z\xbc\xaf') || at(0, 'Rar!') || at(0, '\x28\xb5\x2f\xfd') || at(257, 'ustar')) return 'archive';
  return null;
}

// Every file under a folder. A link is listed and never followed.
function filesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => (e.isDirectory() ? filesUnder(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

export function checkMedia(files, root) {
  const out = [];
  for (const p of files) {
    let head = Buffer.alloc(0), embedded = null;
    if (fs.lstatSync(p).isFile()) {
      const body = fs.readFileSync(p);
      head = body.subarray(0, 512);
      embedded = body.toString('latin1').match(/data:(image|audio|video)\/[\w.+-]+(;[\w=-]+)*;base64,/i);
    }
    const kind = mediaKind(p, head) || (embedded && { image: 'image', audio: 'sound', video: 'video' }[embedded[1].toLowerCase()]);
    if (kind) out.push({ file: path.relative(root, p).replace(/\\/g, '/'), line: 1, rule: 'REG-14', message: `${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind} ${embedded && !mediaKind(p, head) ? 'is embedded in this file' : 'file is in a proposal folder'}; describe it in words and numbers instead, made-up ones included`, text: path.basename(p) });
  }
  return out;
}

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
          hits.push({ line: n, message: `§ ${name[0].toUpperCase() + name.slice(1)} names a ${term.kind} without denying it first; outside the evidence scope`, text: m[0] });
          break;
        }
      }
    }
  }
  return hits;
}

// Declared inputs: by-name rule and the ceiling.
export function checkDeclared(md, { limits = true } = {}) {
  const hits = [];
  const secs = sections(md);
  const inputs = secs.inputs;
  if (!inputs) return { hits: [{ line: 1, message: 'no § Inputs section; a method proposal declares its inputs there', text: 'Inputs' }], declared: new Set() };
  const declared = declaredNames(inputs.text);
  if (!limits) return { hits, declared };
  const lineOf = (name) => (inputs.lines.find((l) => l.s.includes('`' + name + '`')) || { n: inputs.line }).n;
  for (const name of declared) {
    const kind = forbiddenName(name);
    if (kind) hits.push({ line: lineOf(name), message: `declared input is a ${kind}; outside the evidence scope (a method that needs it needs a new claim version)`, text: name });
  }
  const measurements = [...declared].filter(isMeasurement);
  if (measurements.length > MEASUREMENT_CEILING) {
    hits.push({ line: inputs.line, message: `${measurements.length} measurements declared per action (fixture-only fields count); the ceiling is ${MEASUREMENT_CEILING}`, text: measurements.join(', ') });
  }
  return { hits, declared };
}

// Every field in a fixture, once: [name, value]. At the top level a name that holds an object, or a list of
// objects, is a container ("cases") and is not a field; what it holds is read, however deep.
export function fixtureFields(json) {
  const out = new Map();
  const isObj = (v) => v && typeof v === 'object';
  const walk = (v, top, named = false) => {
    if (Array.isArray(v)) {
      const bare = v.filter((x) => !isObj(x));
      if (bare.length && !named) out.set('(a list without a name)', bare);
      for (const x of v) if (isObj(x)) walk(x, false, named);
      return;
    }
    for (const [k, x] of Object.entries(v)) {
      const container = top && isObj(x) && (Array.isArray(x) ? x.some(isObj) : true);
      if (!container && !(out.has(k) && !Array.isArray(x))) out.set(k, x);
      if (isObj(x)) walk(x, false, !container);
    }
  };
  if (isObj(json)) walk(json, true);
  return [...out];
}

// Fixture: every field is declared or metadata. Where the limits apply (`limits`), also no forbidden name and no
// numeric series, except a field that an entry outside the limits declares beside the method (`free`).
export function checkFixture(json, declared, { limits = true, free = new Set() } = {}) {
  const hits = [];
  for (const [k, v] of fixtureFields(json)) {
    if (limits && !free.has(k)) {
      if (Array.isArray(v) && v.length && v.every((x) => typeof x === 'number' || (x && typeof x === 'object'))) {
        hits.push({ message: 'fixture field is a series of values per action (per-event timings or a trace); outside the evidence scope whatever its name', text: k });
        continue;
      }
      const kind = forbiddenName(k);
      if (kind && !FIXTURE_METADATA.has(k)) { hits.push({ message: `fixture field is a ${kind}; outside the evidence scope`, text: k }); continue; }
    }
    if (!declared.has(k) && !FIXTURE_METADATA.has(k)) hits.push({ message: `fixture field is not declared in § Inputs${limits ? ' (a field the rule does not read is declared as fixture-only and counts against the ceiling)' : ''}`, text: k });
  }
  return hits;
}

// The data files of a proposal: everything readable under fixtures/, and what run.json names from elsewhere.
function fixtureFiles(dir, files) {
  const out = new Set(files.filter((p) => path.relative(dir, p).split(path.sep)[0] === 'fixtures' && /\.(json|jsonl|ndjson|csv|tsv)$/i.test(p)));
  try {
    const runs = JSON.parse(fs.readFileSync(path.join(dir, 'run.json'), 'utf8')).runs || [];
    for (const f of runs.flatMap((r) => r.fixtures || [])) { const p = path.resolve(dir, f); if (files.includes(p)) out.add(p); }
  } catch { /* no run.json, or not readable: the evaluation workflow reports that */ }
  return [...out].filter((p) => fs.lstatSync(p).isFile());
}

function readFixture(p) {
  const text = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  if (/\.(csv|tsv)$/i.test(p)) return [Object.fromEntries((text.split(/\r?\n/).find((l) => l.trim()) || '').split(/\.tsv$/i.test(p) ? '\t' : ',').map((h) => [h.trim().replace(/^"|"$/g, ''), null]))];
  if (/\.(jsonl|ndjson)$/i.test(p)) return text.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
  return JSON.parse(text);
}

const namedForbidden = (names) => [...names].filter(forbiddenName).map((n) => ({ message: `declared field is a ${forbiddenName(n)}; outside the evidence scope`, text: n }));
const isEntry = (name) => name === 'PROPOSAL.md' || /^(CRITIQUE|REPRODUCTION)-.*\.md$/i.test(name);

export function checkProposalDir(dir, root = REPO_ROOT) {
  const rel = (p) => path.relative(root, p).replace(/\\/g, '/');
  const slug = path.basename(dir);
  const files = filesUnder(dir);
  const out = checkMedia(files, root); // first, so a folder without a PROPOSAL.md is read too
  const docs = files.filter((p) => path.dirname(p) === dir && p.endsWith('.md') && fs.lstatSync(p).isFile())
    .map((p) => { const md = fs.readFileSync(p, 'utf8'); return { p, name: path.basename(p), md, claims: claimsNamed(tableRow(md, 'Claim addressed')), method: isMethodType(tableRow(md, 'Type')) }; });
  const lineOf = (d, field) => Math.max(1, d.md.split('\n').findIndex((l) => new RegExp(`^\\|\\s*${field}\\s*\\|`, 'i').test(l)) + 1);
  for (const d of docs.filter((x) => isEntry(x.name))) {
    const claim = tableRow(d.md, 'Claim addressed'), data = tableRow(d.md, 'Data used');
    if (!d.claims.length) out.push({ file: rel(d.p), line: lineOf(d, 'Claim addressed'), rule: 'REG-12', message: `"Claim addressed" names none of ${[...QUESTIONS, CLAIM_V1].join(', ')}`, text: claim ?? 'no such row' });
    if (!(data === null && NO_DATA_ROW.has(`${slug}/${d.name}`)) && !dataUsedOk(data)) out.push({ file: rel(d.p), line: lineOf(d, 'Data used'), rule: 'REG-13', message: '"Data used" must be `made up` or `none`; no real person\'s data is accepted', text: data ?? 'no such row' });
  }
  const main = docs.find((d) => d.name === 'PROPOSAL.md');
  if (!main) return out; // the template's presence rule is the maintainers'
  const v1 = main.claims.includes(CLAIM_V1);
  const limits = v1 || (main.method && main.claims.includes('did-this'));
  let declared = new Set();
  if (main.method) {
    const d = checkDeclared(main.md, { limits });
    declared = d.declared;
    out.push(...d.hits.map((h) => ({ file: rel(main.p), ...h })));
    if (limits) out.push(...checkProse(main.md).map((h) => ({ file: rel(main.p), ...h })));
  } else {
    declared = declaredNames((sections(main.md).inputs || { text: '' }).text);
    if (v1) out.push(...namedForbidden(declared).map((h) => ({ file: rel(main.p), line: 1, ...h })));
  }
  // A critique or reproduction beside the proposal may declare extra fixture fields in its § Inputs or § Method.
  // Beside a `did-this` method, one that is itself outside the limits may declare a field the method may not use.
  const free = new Set(), own = new Set(declared);
  for (const d of docs.filter((x) => x !== main)) {
    const s = sections(d.md);
    const names = new Set(['inputs', 'method'].flatMap((n) => (s[n] ? [...declaredNames(s[n].text)] : [])));
    const dLimits = d.claims.includes(CLAIM_V1) || (d.method && d.claims.includes('did-this'));
    for (const n of names) { declared.add(n); if (!v1 && isEntry(d.name) && d.claims.length && !dLimits && !own.has(n)) free.add(n); }
    if ((v1 && !main.method) || (!limits && dLimits)) out.push(...namedForbidden(names).map((h) => ({ file: rel(d.p), line: 1, ...h })));
  }
  for (const p of fixtureFiles(dir, files)) {
    let json;
    try { json = readFixture(p); } catch (e) { out.push({ file: rel(p), line: 1, message: `fixture cannot be read (${e.message})`, text: path.basename(p) }); continue; }
    out.push(...checkFixture(json, declared, { limits, free }).map((h) => ({ file: rel(p), line: 1, ...h })));
  }
  return out;
}

export function checkAll(root = REPO_ROOT, only) {
  const base = path.join(root, 'proposals');
  const dirs = only ? [path.resolve(only)] : fs.readdirSync(base).map((n) => path.join(base, n)).filter((p) => fs.lstatSync(p).isDirectory());
  const loose = only ? [] : fs.readdirSync(base, { withFileTypes: true }).filter((e) => !e.isDirectory()).map((e) => path.join(base, e.name));
  return { dirs: dirs.length, hits: [...checkMedia(loose, root), ...dirs.flatMap((d) => checkProposalDir(d, root))] };
}

function main(argv) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  if (args.length > 1) { console.error('usage: check-proposals.mjs [proposals/<slug>] [--json]'); return 2; }
  if (args[0] && !fs.existsSync(args[0])) { console.error(`check-proposals: no such folder ${args[0]}`); return 2; }
  const { dirs, hits } = checkAll(REPO_ROOT, args[0]);
  if (json) console.log(JSON.stringify({ proposals: dirs, hits }, null, 2));
  else {
    for (const h of hits) console.log(`${h.file}:${h.line}: ${h.rule || 'REG-06'} ${h.message} · «${h.text}»`);
    console.log(hits.length
      ? `check-proposals: ${hits.length} hit${hits.length === 1 ? '' : 's'} in ${dirs} proposal folder${dirs === 1 ? '' : 's'}. The rules are in proposals/TEMPLATE.md. A method that needs a field outside the evidence scope needs a new claim version, opened by a decision-log row.`
      : `check-proposals: clean (${dirs} proposal folder${dirs === 1 ? '' : 's'}).`);
  }
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
