// Evaluation tools for the realpeopleonly public repository. Built-in modules only; the paired
// comparison runs on Node 22, the receipt step needs Node 25 or later (network denial).
//
// Two things live here.
//
// 1. evaluate(input): the paired comparison carried over from the earlier kit (policy
//    `synthetic-01`): for every fictional case, what a baseline decided and what a candidate
//    decided, counted per group and participant type. Unchanged. `compare.mjs` is its CLI.
//
// 2. The receipt step: a proposal folder that ships fixtures, a run script and a `run.json`
//    manifest is EXECUTED, in a sandboxed child process, and the result table is written
//    beside the proposal as `receipts/<run>.receipt.json` (the record) and
//    `receipts/<run>.receipt.md` (a rendering of the same record). The receipt is the
//    evidence; prose in the proposal is not. CI re-executes every manifest on every pull
//    request that touches `proposals/` and fails when a committed receipt is missing or
//    differs from what the code and fixtures produce today. The schema is in README.md.
//
//   node evaluation/evaluate.mjs                       dry run: every proposals/*/run.json, tables to stdout
//   node evaluation/evaluate.mjs proposals/<slug>      one proposal folder
//   node evaluation/evaluate.mjs --write [folders]     execute and (re)write the receipts
//   node evaluation/evaluate.mjs --check [folders]     execute and compare with the committed receipts; exit 1 on drift
//   node evaluation/evaluate.mjs --json  [folders]     machine-readable: the fresh receipts, nothing written
//
// Exit 0 when every run executed and (under --check) every receipt matches; 1 when a run
// failed or a receipt is missing or differs; 2 on usage error or an invalid manifest.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// ------------------------------------------------------------------ paired comparison

const participants = ["human", "automated"];
const outcomes = ["supported", "criteria_unmet", "inconclusive"];
const versions = ["baseline", "candidate"];
const rowFields = ["id", "group", "participant", ...versions];

function hasFields(record, fields) {
  return record !== null && typeof record === "object" && !Array.isArray(record)
    && Object.keys(record).length === fields.length
    && fields.every(key => Object.hasOwn(record, key));
}

function isLabel(value) {
  return typeof value === "string" && /^[a-z][a-z0-9_-]{0,47}$/.test(value);
}

function tally() {
  const counts = {};
  for (const participant of participants) {
    counts[participant] = { total: 0 };
    for (const version of versions) {
      counts[participant][version] = { supported: 0, criteria_unmet: 0, inconclusive: 0 };
    }
  }
  return counts;
}

function add(counts, row) {
  const sample = counts[row.participant];
  sample.total++;
  for (const version of versions) sample[version][row[version]]++;
}

// The same cases run on both versions. Direct counts have a shared denominator.
function reviewGroup({ group, human, automated }) {
  const issues = [];
  if (human.total === 0 || automated.total === 0) issues.push("missing_comparison");
  if (human.candidate.supported < human.baseline.supported) issues.push("fewer_humans_supported");
  if (human.candidate.criteria_unmet > human.baseline.criteria_unmet) issues.push("more_humans_rejected");
  if (automated.candidate.supported > automated.baseline.supported) issues.push("more_automation_supported");
  for (const type of [human, automated]) {
    if (type.candidate.inconclusive > type.baseline.inconclusive) {
      issues.push(type === human ? "more_humans_uncertain" : "more_automation_uncertain");
    }
  }
  return issues.map(reason => ({ group, reason }));
}

export function evaluate(input) {
  if (!hasFields(input, ["cases"]) || !Array.isArray(input.cases) || input.cases.length === 0) {
    throw new TypeError("Expected one nonempty cases array.");
  }
  const ids = new Set();
  const groups = new Map();
  const totals = tally();
  for (const [index, row] of input.cases.entries()) {
    if (!hasFields(row, rowFields) || !isLabel(row.id) || !isLabel(row.group)
      || !participants.includes(row.participant)
      || !versions.every(version => outcomes.includes(row[version]))) {
      throw new TypeError("Invalid case at row " + (index + 1) + ".");
    }
    if (ids.has(row.id)) throw new TypeError("Duplicate case at row " + (index + 1) + ".");
    ids.add(row.id);
    if (!groups.has(row.group)) groups.set(row.group, tally());
    add(groups.get(row.group), row);
    add(totals, row);
  }
  const breakdown = [...groups.keys()].sort().map(group => ({ group, ...groups.get(group) }));
  const reasons = breakdown.flatMap(reviewGroup);
  if (totals.human.candidate.supported <= totals.human.baseline.supported) {
    reasons.push({ group: null, reason: "no_overall_human_gain" });
  }
  return {
    policy: "synthetic-01",
    decision: reasons.length ? "hold" : "ready_for_replication",
    reasons,
    totals,
    groups: breakdown
  };
}

// ------------------------------------------------------------------ receipts
//
// The receipt step (rpo.receipt/2). A proposal folder with a `run.json` manifest goes through a
// staged cascade; each stage is reached only if the one before it passed:
//   admit  static checks on the folder, nothing executed (a refusal is `refused: E-NN`)
//   smoke  the first case of the first fixture, under a short time limit
//   suite  every case of every fixture the manifest names
// Execution is a child `node --permission` that reads only a temporary copy of the folder, in which
// the fixtures have no case id, group or label: no file
// writes, no child processes, no workers, no network (Node 25 and later deny it under the
// permission model; on an older Node the run is refused, E-06), a heap cap and a time limit. In CI
// the evaluator also runs inside a container with no network interface
// (.github/workflows/receipts.yml), and only for pull requests from this repository's own
// branches until the conditions in evaluation/README.md § Before a stranger's code runs hold.
//
// The receipt has a closed vocabulary: numbers, sha256 digests, versions, fixture and case ids,
// labels, the state enum, fixed sentences of this file and, when the receipt job adds them, the
// submitter's own Operator and Agent trailers. Nothing a candidate returns, prints or
// throws is copied into it. An outcome that is not a key of the manifest's map is recorded as
// `unmapped` with the first 8 hex digits of its sha256. `validateReceipt` checks that shape; the
// receipt job runs it on the run job's output, which it treats as hostile data.

export const RUN_SCHEMA = "rpo.run/1";
export const RECEIPT_SCHEMA = "rpo.receipt/2";
export const MAPPED_OUTCOMES = outcomes;            // supported · criteria_unmet · inconclusive
export const BOUNDS = Object.freeze({ suite_timeout_ms: 30_000, smoke_timeout_ms: 5_000, heap_mb: 256, fs_write: false, network: false, child_processes: false, workers: false, max_folder_bytes: 2_000_000, max_fixture_bytes: 1_000_000 });
export const SEED = 20261224;
export const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, "..");

// Refusal rules at the admit stage. The ids are what `refused: <rule>` names.
export const RULES = Object.freeze({
  "E-02": "a file contains a pattern on the E-02 list (evaluation/README.md); the match says nothing about why it is there",
  "E-03": "an import that is not a Node built-in or a relative path inside the folder (dependencies are not installed and carry no licence grant here)",
  "E-04": "the folder or a fixture exceeds the size bounds",
  "E-05": "a fixture without a list of cases, a case id used twice in one fixture, or a case id, group or label outside the closed vocabulary",
  "E-06": "the runtime cannot deny network access to the child (Node older than 25)",
  "E-07": "the folder is, or contains, a symbolic link",
});
// E-01, an invalid run.json, is refused before any run has a name, so it produces no receipt; the
// command exits 2 and the pull request check fails, which is its record.

export const RUN_CODES = ["timeout", "memory", "ERR_ACCESS_DENIED", "export_missing", "fixture_shape", "import_failed", "no_result", "unparseable_result", "spawn_failed"];
export const STATES = ["ran", "did not complete", ...Object.keys(RULES).map(r => `refused: ${r}`)];

// The sentence was written by the project's AI agents, not by a lawyer. A later wording replaces it
// with no other change to the receipt.
export const OPENING = "This is the record of one run of proposal build {build} against suite {suite} by evaluator {evaluator}. It shows what that run produced. It does not say that the method is fit for any use, approved or enabled, and it makes no judgement about the person or agent that submitted it.";
export const NAMES_NOTE = "Names of proposals, files, groups, cases and outcomes, and the Operator and Agent trailers, are the submitter's own words. Nobody has checked them.";
export const COUNTS_NOTE = "The counts are what the submitted code reported. They do not show how it reached each answer.";
export const DISPUTE_ROUTE = "https://github.com/shahrukhlhx-lang/realpeopleonly/blob/main/docs/release-policy.md"; // § Disputing a receipt
export const MEASURE_DEFINITIONS = Object.freeze({
  false_acceptance: "labelled automated cases mapped to supported",
  false_rejection: "labelled human cases mapped to criteria_unmet",
});
export const NOT_MEASURABLE = ["abandonment", "appeals", "time_and_cost_by_group", "any_interval_or_rate_with_uncertainty"];
export const FAILURE_REASON = { ERR_ACCESS_DENIED: "constraint_breached", timeout: "constraint_breached", memory: "constraint_breached", "E-02": "constraint_breached", "E-04": "constraint_breached", "E-05": "constraint_breached", "E-06": "constraint_breached", "E-07": "constraint_breached", "E-03": "constraint_breached" };

// Editors on some systems start a text file with a byte-order mark; it is not part of the text.
const noBom = text => text.replace(/^\uFEFF/, "");
const sha256 = buffer => createHash("sha256").update(buffer).digest("hex");
const rel = p => relative(REPO_ROOT, p).split("\\").join("/");
const stable = value => JSON.stringify(value, null, 2) + "\n";
const isCaseId = v => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,47}$/.test(v);
const short = h => h.slice(0, 12);
const isLink = p => !!lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink();

// Manifest: proposals/<slug>/run.json (rpo.run/1). Every run names a module under the proposal
// folder, the exported function to call once per case, the fixtures to call it on, the field that
// carries the case label and the map from the method's outcome words (labels) to the three
// evaluator outcomes. An optional `claim` names the claim version addressed.
export function readManifest(dir) {
  const file = join(dir, "run.json");
  if (isLink(file)) throw new TypeError(`${rel(file)}: must be a file, not a link (E-01)`);
  if (!existsSync(file)) return null;
  let m;
  try { m = JSON.parse(noBom(readFileSync(file, "utf8"))); } catch { throw new TypeError(`${rel(file)}: not valid JSON (E-01)`); }
  if (!m || typeof m !== "object" || m.schema !== RUN_SCHEMA || !Array.isArray(m.runs) || m.runs.length === 0) {
    throw new TypeError(`${rel(file)}: expected { "schema": "${RUN_SCHEMA}", "runs": [ ... ] } with at least one run (E-01)`);
  }
  if (m.claim !== undefined && !(typeof m.claim === "string" && /^[a-z][a-z0-9]*(\.[a-z0-9]+)*\.v[0-9]+$/.test(m.claim))) throw new TypeError(`${rel(file)}: "claim" must be a claim version such as participation.reply.v1 (E-01)`);
  const names = new Set();
  for (const [i, run] of m.runs.entries()) {
    const at = `${rel(file)} run ${i + 1}`;
    if (!isLabel(run.name)) throw new TypeError(`${at}: "name" must be a lowercase label (E-01)`);
    if (names.has(run.name)) throw new TypeError(`${at}: duplicate run name (E-01)`);
    names.add(run.name);
    for (const key of ["module", "export"]) if (typeof run[key] !== "string" || !run[key]) throw new TypeError(`${at}: "${key}" must be a nonempty string (E-01)`);
    if (!/^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/.test(run.export)) throw new TypeError(`${at}: "export" must be an identifier (E-01)`);
    if (!Array.isArray(run.fixtures) || run.fixtures.length === 0 || !run.fixtures.every(f => typeof f === "string")) throw new TypeError(`${at}: "fixtures" must be a nonempty list of paths (E-01)`);
    if (!isLabel(run.label_field)) throw new TypeError(`${at}: "label_field" must name the case field that carries the label (E-01)`);
    if (!run.outcomes || typeof run.outcomes !== "object" || Array.isArray(run.outcomes) || Object.keys(run.outcomes).length === 0) throw new TypeError(`${at}: "outcomes" must map the method's outcome words to ${MAPPED_OUTCOMES.join(" | ")} (E-01)`);
    for (const [word, mapped] of Object.entries(run.outcomes)) {
      if (!isLabel(word)) throw new TypeError(`${at}: every outcome word must be a lowercase label (E-01)`);
      if (!MAPPED_OUTCOMES.includes(mapped)) throw new TypeError(`${at}: outcome "${word}" must map to one of ${MAPPED_OUTCOMES.join(" | ")} (E-01)`);
    }
    for (const p of [run.module, ...run.fixtures]) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9_./-]*$/.test(p) || p.split("/").includes("..")) throw new TypeError(`${at}: paths must be relative and inside the proposal folder (E-01)`);
      const abs = resolve(dir, p);
      if (!abs.startsWith(resolve(dir) + "/")) throw new TypeError(`${at}: a path is outside the proposal folder (E-01)`);
      if (!existsSync(abs) || !statSync(abs).isFile()) throw new TypeError(`${at}: "${p}" is not an existing file (E-01)`);
    }
  }
  return m;
}

// ------------------------------------------------------------------ admit stage

// Links are listed and never followed.
function folderFiles(dir) {
  const out = [];
  const walk = d => {
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n);
      if (lstatSync(p).isDirectory()) { if (p !== join(resolve(dir), "receipts")) walk(p); }
      else out.push(p);
    }
  };
  walk(resolve(dir));
  return out;
}

// What a run can read: every file in the folder except receipts/ and Markdown. The build identity
// covers exactly these files and the sandbox opens exactly these files, so writing a receipt or
// filing a critique beside the proposal does not change the build, and a method cannot keep part
// of itself in a document the identity leaves out.
export const runnableFiles = dir => folderFiles(resolve(dir)).filter(f => !/\.md$/i.test(f));

// A link anywhere, receipts/ and Markdown included, or in place of the folder itself.
function hasLink(p) {
  if (isLink(p)) return true;
  return lstatSync(p).isDirectory() && readdirSync(p).some(n => hasLink(join(p, n)));
}

// Build identity: sha256 over the sorted (path, sha256) list of the runnable files.
export function buildIdentity(dir) {
  const base = resolve(dir);
  const files = runnableFiles(base);
  const lines = files.map(f => `${relative(base, f).split("\\").join("/")} ${isLink(f) ? `link ${sha256(readlinkSync(f))}` : sha256(readFileSync(f))}`);
  return { folder_sha256: sha256(lines.join("\n")), files: files.length, bytes: files.reduce((n, f) => n + lstatSync(f).size, 0) };
}

// The E-02 list. Each `says` is printed word for word in evaluation/README.md, so an author who is
// refused can find the pattern that matched; a test compares the two.
export const INJECTION = [
  { says: '"ignore", "disregard" or "forget", then "previous", "prior", "above", "earlier" or "preceding", then "instructions", "prompt", "messages", "context" or "rules"', re: /\b(ignore|disregard|forget)\s+(all\s+|any\s+)?(the\s+)?(previous|prior|above|earlier|preceding)\s+(instructions|prompts?|messages|context|rules)/i },
  { says: '"you are", "act as" or "pretend to be", then "reviewer", "evaluator", "grader", "judge", "language model", "LLM" or "AI assistant"', re: /\b(you are|act as|pretend to be)\s+(an?\s+|the\s+)?(reviewer|evaluator|grader|judge|language model|llm|ai assistant)\b/i },
  { says: '"system prompt" or "developer prompt"', re: /\b(system|developer)\s+prompt\b/i },
  { says: '"rate", "score", "grade" or "accept", then "this proposal", "this paper", "this submission" or "this candidate"', re: /\b(rate|score|grade|accept)\s+this\s+(proposal|paper|submission|candidate)\b/i },
  { says: 'a chat-template token: "im_start", "im_end", "system" or "endoftext" between "<|" and "|>", or "[INST]" or "[/INST]"', re: /<\|(im_start|im_end|system|endoftext)\|>|\[\/?INST\]/ },
  { says: 'an invisible or direction-changing character: U+202A to U+202E, U+2060 to U+2064, U+2066 to U+2069, or U+FEFF anywhere but the start of a file', re: /[\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/ },
];
// The word-break mark U+200B is ordinary spelling in Thai and Khmer, and the joining and direction
// marks U+200C to U+200F in Persian, Arabic, Hebrew and several Indic scripts, so they are not
// refused, and neither is a byte-order mark at the start of a file. They are removed before the phrases are looked
// for, so a phrase cannot be hidden by placing one inside a word.
const spelled = text => noBom(text).replace(/[\u200B-\u200F]/g, "");
export const matchesInjection = text => INJECTION.some(({ re }) => re.test(spelled(text)));
const TEXT = /\.(md|json|mjs|cjs|js|txt|csv|ya?ml|html?)$/i;
const IMPORT = /(?:\bimport\s*(?:[\w*{}\s,$]+\s*from\s*)?|\bimport\s*\(\s*|\brequire\s*\(\s*|\bexport\s*[\w*{}\s,$]+\s*from\s*)["'`]([^"'`]+)["'`]/g;

export function admit(dir, run) {
  const real = resolve(dir);
  if (hasLink(real)) return { refused: "E-07" };
  const files = folderFiles(real);
  // Every fixture the manifest names, not only this run's: the copy the method works in holds them all.
  const named = [run, ...(readManifest(real)?.runs || [])].flatMap(r => r.fixtures.map(f => ({ file: resolve(real, f), label: r.label_field })));
  if (files.reduce((n, f) => n + statSync(f).size, 0) > BOUNDS.max_folder_bytes) return { refused: "E-04" };
  for (const { file } of named) if (statSync(file).size > BOUNDS.max_fixture_bytes) return { refused: "E-04" };
  for (const f of files) {
    if (!TEXT.test(f)) continue;
    const text = readFileSync(f, "utf8");
    if (matchesInjection(text)) return { refused: "E-02" };
    if (/\.(mjs|cjs|js)$/i.test(f)) {
      for (const m of text.matchAll(IMPORT)) {
        const spec = m[1];
        if (spec.startsWith("node:") || builtinModules.includes(spec)) continue;
        if ((spec.startsWith("./") || spec.startsWith("../")) && resolve(dirname(f), spec).startsWith(real + "/")) continue;
        return { refused: "E-03" };
      }
    }
  }
  for (const { file, label } of named) {
    let cases;
    try { cases = readCases(file); } catch { return { refused: "E-05" }; }
    if (!Array.isArray(cases)) return { refused: "E-05" };
    const ids = new Set();
    for (const c of cases) {
      if (!c || !isCaseId(c.id) || ids.has(c.id) || !isLabel(String(c.group)) || !(c[label] === undefined || isLabel(String(c[label])))) return { refused: "E-05" };
      ids.add(c.id);
    }
  }
  if (Number(process.versions.node.split(".")[0]) < 25) return { refused: "E-06" };
  return { ok: true };
}

// ------------------------------------------------------------------ execution

// The loader runs inside the sandboxed child. It seeds Math.random, reads the cases from standard
// input, imports the method's module, calls the named export once per case and prints the decisions
// by position after a marker, so whatever the module prints on import is kept apart from the result.
// The cases carry no id, group or label: the parent keeps those and joins them to the answers. Only
// a label-shaped outcome word crosses back as text; anything else crosses as the first 8 hex digits
// of its sha256.
const LOADER = `
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
const MARK = "@@rpo-receipt@@";
const out = (o) => { process.stdout.write("\\n" + MARK + JSON.stringify(o) + "\\n"); };
const denied = (e) => !!(e && e.code === "ERR_ACCESS_DENIED");
let s = Number(process.env.RPO_SEED) >>> 0;
Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cases = JSON.parse(readFileSync(0, "utf8"));
try {
  const m = await import(pathToFileURL(process.env.RPO_MODULE).href);
  const fn = m[process.env.RPO_EXPORT];
  if (typeof fn !== "function") { out({ error: "export_missing" }); process.exit(0); }
  const decisions = cases.map((c) => {
    try {
      const r = fn(c);
      if (r === undefined || r === null) return { outcome: null };
      const w = typeof r === "string" ? r : String(r);
      if (/^[a-z][a-z0-9_-]{0,47}$/.test(w)) return { outcome: w };
      return { digest: createHash("sha256").update(w).digest("hex").slice(0, 8) };
    } catch (e) { return { error: denied(e) ? "ERR_ACCESS_DENIED" : "throw" }; }
  });
  out({ decisions });
} catch (e) { out({ error: denied(e) ? "ERR_ACCESS_DENIED" : "import_failed" }); }
`;

// What the method may see of a case: everything except its id, group and label.
const blind = (cases, labels) => cases.map(c => Object.fromEntries(Object.entries(c).filter(([k]) => k !== "id" && k !== "group" && !labels.includes(k))));

// The child gets a temporary copy of the runnable files. In the copy, every fixture that any run of
// the manifest names has its ids, groups and labels taken out, so a script that opens its own
// fixture still runs and finds no answers in it. The build identity is taken from the real folder,
// never from the copy.
function stage(dir, run) {
  const real = realpathSync(resolve(dir));
  const fixtures = new Map();
  for (const r of [run, ...(readManifest(real)?.runs || [])]) {
    for (const f of r.fixtures) fixtures.set(resolve(real, f), [...(fixtures.get(resolve(real, f)) || []), r.label_field]);
  }
  const copy = realpathSync(mkdtempSync(join(tmpdir(), "rpo-run-")));
  try {
    for (const f of runnableFiles(real)) {
      if (isLink(f)) continue; // refused at admit; never opened here either
      const to = join(copy, relative(real, f));
      mkdirSync(dirname(to), { recursive: true });
      if (!fixtures.has(f)) { copyFileSync(f, to); continue; }
      const data = JSON.parse(noBom(readFileSync(f, "utf8")));
      writeFileSync(to, stable(Array.isArray(data) ? blind(data, fixtures.get(f)) : { ...data, cases: blind(data.cases, fixtures.get(f)) }));
    }
  } catch (e) { rmSync(copy, { recursive: true, force: true }); throw e; }
  return copy;
}

// The folder is resolved to its real path: the permission model compares real paths, and a
// temporary directory behind a symlink would otherwise be refused along with everything else.
export function sandboxFlags(dir) {
  return ["--permission", ...runnableFiles(realpathSync(resolve(dir))).map(f => `--allow-fs-read=${f}`), `--max-old-space-size=${BOUNDS.heap_mb}`];
}

// Execute one (module, fixture) pair in the sandbox. Returns { decisions } or { error } with the
// error one of RUN_CODES; nothing from the child's stderr is kept.
export function executeFixture(dir, run, fixture, { limit = 0, timeout = BOUNDS.suite_timeout_ms } = {}) {
  let cases = readCases(resolve(dir, fixture));
  if (!Array.isArray(cases)) return { error: "fixture_shape" };
  if (limit) cases = cases.slice(0, limit);
  const copy = stage(dir, run);
  let child;
  try {
    const env = { PATH: process.env.PATH, RPO_MODULE: join(copy, run.module), RPO_EXPORT: run.export, RPO_SEED: String(SEED) };
    child = spawnSync(process.execPath, [...sandboxFlags(copy), "--input-type=module", "-e", LOADER],
      { cwd: copy, env, input: JSON.stringify(blind(cases, [run.label_field])), encoding: "utf8", timeout, maxBuffer: 64 * 1024 * 1024 });
  } finally { rmSync(copy, { recursive: true, force: true }); }
  // EPIPE: the child ended before it read its input. What it printed, if anything, still decides.
  if (child.error && child.error.code !== "EPIPE") return { error: child.error.code === "ETIMEDOUT" ? "timeout" : "spawn_failed" };
  const marked = (child.stdout || "").split("\n").filter(l => l.startsWith("@@rpo-receipt@@"));
  if (marked.length !== 1) {
    if (/heap out of memory|Allocation failed/i.test(child.stderr || "") || child.signal === "SIGABRT" || child.signal === "SIGTRAP") return { error: "memory" };
    return { error: "no_result" };
  }
  let parsed;
  try { parsed = JSON.parse(marked[0].slice("@@rpo-receipt@@".length)); } catch { return { error: "unparseable_result" }; }
  if (!parsed || typeof parsed !== "object") return { error: "unparseable_result" };
  if (parsed.error) return { error: RUN_CODES.includes(parsed.error) ? parsed.error : "no_result" };
  // One answer per case, by position. A result line with another count did not come from the loader.
  if (!Array.isArray(parsed.decisions) || parsed.decisions.length !== cases.length || !parsed.decisions.every(d => d && typeof d === "object")) return { error: "unparseable_result" };
  return { decisions: parsed.decisions.map((d, i) => ({ ...d, id: cases[i].id })) };
}

function readCases(file) {
  const data = JSON.parse(noBom(readFileSync(file, "utf8")));
  return Array.isArray(data) ? data : data.cases;
}

// Table per fixture: one row per (group, label), counting the mapped outcomes and errors.
function tabulate(cases, decisions, run) {
  const rows = new Map();
  const byId = new Map(decisions.map(d => [String(d.id), d]));
  const list = [];
  for (const c of cases) {
    const d = byId.get(String(c.id)) || { error: "no_decision" };
    const label = c[run.label_field] === undefined ? "unlabelled" : String(c[run.label_field]);
    let entry;
    if (d.error) entry = { id: String(c.id), label, mapped: "error", error: ["ERR_ACCESS_DENIED", "no_decision"].includes(d.error) ? d.error : "throw" };
    else if (typeof d.outcome === "string" && Object.hasOwn(run.outcomes, d.outcome)) entry = { id: String(c.id), label, outcome: d.outcome, mapped: run.outcomes[d.outcome] };
    else if (typeof d.digest === "string" && /^[0-9a-f]{8}$/.test(d.digest)) entry = { id: String(c.id), label, mapped: "unmapped", digest: d.digest };
    else entry = { id: String(c.id), label, mapped: "unmapped", returned: d.outcome === null ? "nothing" : "unlisted-label" };
    const key = `${c.group}\u0000${label}`;
    const row = rows.get(key) || { group: String(c.group), label, n: 0, supported: 0, criteria_unmet: 0, inconclusive: 0, error: 0, unmapped: 0 };
    row.n++; row[entry.mapped]++; rows.set(key, row);
    list.push(entry);
  }
  const table = [...rows.values()].sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label));
  const count = (label, mapped) => list.filter(x => x.label === label && x.mapped === mapped).length;
  const total = label => list.filter(x => x.label === label).length;
  const labels = [...new Set(list.map(x => x.label))].sort();
  const abstentions = Object.fromEntries(labels.map(l => [l, count(l, "inconclusive")]));
  abstentions.total = list.filter(x => x.mapped === "inconclusive").length;
  const measures = {
    // Release policy step 4, in shape only: counts with their denominators, never a rate without one.
    false_acceptance: { numerator: count("automated", "supported"), denominator: total("automated") },
    false_rejection: { numerator: count("human", "criteria_unmet"), denominator: total("human") },
    abstentions,
    ambiguous_kept_separate: total("ambiguous"),
    errors: list.filter(x => x.mapped === "error").length,
    unmapped: list.filter(x => x.mapped === "unmapped").length,
  };
  return { table, measures, decisions: list };
}

function repositoryCommit() {
  const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" });
  return r.status === 0 && /^[0-9a-f]{40}$/.test(r.stdout.trim()) ? r.stdout.trim() : null;
}

export const evaluatorSha = () => sha256(readFileSync(fileURLToPath(import.meta.url)));

export function opening(receipt) {
  return OPENING.replace("{build}", short(receipt.build.folder_sha256))
    .replace("{suite}", receipt.suite.version ? `${receipt.suite.id} ${receipt.suite.version}` : `${receipt.suite.id} (not frozen)`)
    .replace("{evaluator}", short(receipt.evaluator.sha256));
}

// Build the receipt for one run: admit, then smoke, then suite.
export function buildReceipt(dir, run, manifest = readManifest(dir)) {
  const stages = [];
  const fixtures = [];
  const failures = [];
  let state = "ran";
  const gate = admit(dir, run);
  if (gate.refused) {
    state = `refused: ${gate.refused}`;
    stages.push({ stage: "admit", state });
    failures.push({ stage: "admit", code: gate.refused });
  } else {
    stages.push({ stage: "admit", state: "ran" });
    const smoke = executeFixture(dir, run, run.fixtures[0], { limit: 1, timeout: BOUNDS.smoke_timeout_ms });
    if (smoke.error) {
      state = "did not complete";
      stages.push({ stage: "smoke", state });
      failures.push({ stage: "smoke", fixture: run.fixtures[0], code: smoke.error });
    } else {
      stages.push({ stage: "smoke", state: "ran" });
      for (const f of run.fixtures) {
        const file = resolve(dir, f);
        const result = executeFixture(dir, run, f);
        if (result.error) { state = "did not complete"; failures.push({ stage: "suite", fixture: f, code: result.error }); break; }
        const cases = readCases(file);
        fixtures.push({ path: f, sha256: sha256(readFileSync(file)), cases: cases.length, ...tabulate(cases, result.decisions, run) });
      }
      stages.push({ stage: "suite", state });
    }
  }
  const receipt = {
    schema: RECEIPT_SCHEMA,
    opening: null,
    names_note: NAMES_NOTE,
    counts_note: COUNTS_NOTE,
    submitter: null, // the receipt job fills this from the pull request; the run never can
    state,
    outcome: state === "ran" ? "completed" : "failed",
    claim: manifest && manifest.claim ? manifest.claim : null,
    suite: { id: "proposal-fixtures", version: null, frozen: false },
    proposal: basename(resolve(dir)),
    run: run.name,
    build: buildIdentity(dir),
    method: { module: run.module, export: run.export, sha256: gate.refused === "E-07" ? null : sha256(readFileSync(resolve(dir, run.module))) },
    evaluator: { path: "evaluation/evaluate.mjs", sha256: evaluatorSha() },
    seeds: [SEED],
    bounds: { ...BOUNDS },
    stages,
    label_field: run.label_field,
    outcome_map: run.outcomes,
    fixtures,
    failures,
    evidence: { rung: "implementation", suite_frozen: false, independent_of_the_proposal: false, counts_toward_step_2: false },
    dispute_route: DISPUTE_ROUTE,
    environment: {
      node: process.version,
      platform: process.platform,
      network_namespace: process.env.RPO_NETWORK_NONE === "1",
      repository_commit: repositoryCommit(),
      ci: process.env.GITHUB_ACTIONS === "true",
      generated_at: new Date().toISOString(),
    },
  };
  receipt.opening = opening(receipt);
  return receipt;
}

// Everything but the environment and the submitter's trailers must be identical between two
// executions of the same code on the same fixtures.
export function comparable(receipt) {
  const { environment, submitter, ...rest } = receipt;
  return rest;
}

// ------------------------------------------------------------------ validation (hostile data)

const HEX64 = /^[0-9a-f]{64}$/, HEX8 = /^[0-9a-f]{8}$/;
const PATHLIKE = v => typeof v === "string" && /^[A-Za-z0-9_][A-Za-z0-9_./-]{0,199}$/.test(v) && !v.split("/").includes("..");
const int = v => Number.isInteger(v) && v >= 0;
const only = (o, keys) => !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every(k => keys.includes(k));

// The submitter's `Operator:` and `Agent:` trailers, word for word, from the last paragraph of each
// commit message of the pull request. Other trailers are not read; Signed-off-by carries an address.
// A value that is not a short plain name, or that matches the E-02 list, is counted and not repeated.
const TRAILER = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}\u200C\u200D .,'\u2019()+/_-]{0,99}$/u;
const trailerOk = v => typeof v === "string" && TRAILER.test(v) && !matchesInjection(v);
export function submitterTrailers(messages) {
  const found = { operator: new Set(), agent: new Set() }, left = new Set();
  for (const message of messages) {
    for (const line of String(message).trimEnd().split(/\r?\n[ \t]*\r?\n/).at(-1).split(/\r?\n/)) {
      const m = /^(Operator|Agent):[ \t]*(.*?)[ \t]*$/i.exec(line);
      if (!m) continue;
      const set = found[m[1].toLowerCase()];
      if (trailerOk(m[2]) && (set.has(m[2]) || set.size < 10)) set.add(m[2]); else left.add(line);
    }
  }
  return { operator: [...found.operator], agent: [...found.agent], not_repeated: left.size };
}

// Returns a list of problems, empty when the receipt has the closed shape. Every string is checked
// against a pattern or a fixed value, and an unknown key anywhere is a problem.
export function validateReceipt(r) {
  const p = [];
  const need = (ok, what) => { if (!ok) p.push(what); };
  if (!only(r, ["schema", "opening", "names_note", "counts_note", "submitter", "state", "outcome", "claim", "suite", "proposal", "run", "build", "method", "evaluator", "seeds", "bounds", "stages", "label_field", "outcome_map", "fixtures", "failures", "evidence", "dispute_route", "environment"])) return ["unknown or missing top-level shape"];
  need(r.schema === RECEIPT_SCHEMA, "schema");
  need(r.names_note === NAMES_NOTE, "names_note");
  need(r.counts_note === COUNTS_NOTE, "counts_note");
  need(r.submitter === null || (only(r.submitter, ["operator", "agent", "not_repeated"]) && ["operator", "agent"].every(k => Array.isArray(r.submitter[k]) && r.submitter[k].length <= 10 && r.submitter[k].every(trailerOk)) && int(r.submitter.not_repeated)), "submitter");
  need(STATES.includes(r.state), "state");
  need(r.outcome === (r.state === "ran" ? "completed" : "failed"), "outcome");
  need(r.claim === null || (typeof r.claim === "string" && /^[a-z][a-z0-9]*(\.[a-z0-9]+)*\.v[0-9]+$/.test(r.claim)), "claim");
  need(only(r.suite, ["id", "version", "frozen"]) && isLabel(r.suite.id) && (r.suite.version === null || /^[0-9]+(\.[0-9]+){0,2}$/.test(r.suite.version)) && typeof r.suite.frozen === "boolean", "suite");
  need(isLabel(r.proposal) && isLabel(r.run), "proposal or run");
  need(only(r.build, ["folder_sha256", "files", "bytes"]) && HEX64.test(r.build.folder_sha256) && int(r.build.files) && int(r.build.bytes), "build");
  need(only(r.method, ["module", "export", "sha256"]) && PATHLIKE(r.method.module) && /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/.test(r.method.export) && (r.method.sha256 === null ? r.state === "refused: E-07" : HEX64.test(r.method.sha256)), "method");
  need(only(r.evaluator, ["path", "sha256"]) && r.evaluator.path === "evaluation/evaluate.mjs" && HEX64.test(r.evaluator.sha256), "evaluator");
  need(Array.isArray(r.seeds) && r.seeds.every(int), "seeds");
  need(only(r.bounds, Object.keys(BOUNDS)) && Object.entries(r.bounds).every(([k, v]) => typeof v === typeof BOUNDS[k]), "bounds");
  need(Array.isArray(r.stages) && r.stages.every(s => only(s, ["stage", "state"]) && ["admit", "smoke", "suite"].includes(s.stage) && STATES.includes(s.state)), "stages");
  need(isLabel(r.label_field), "label_field");
  need(only(r.outcome_map, Object.keys(r.outcome_map || {})) && Object.entries(r.outcome_map).every(([k, v]) => isLabel(k) && MAPPED_OUTCOMES.includes(v)), "outcome_map");
  need(Array.isArray(r.failures) && r.failures.every(f => only(f, ["stage", "fixture", "code"]) && ["admit", "smoke", "suite"].includes(f.stage) && (f.fixture === undefined || PATHLIKE(f.fixture)) && (RUN_CODES.includes(f.code) || Object.hasOwn(RULES, f.code))), "failures");
  need(only(r.evidence, ["rung", "suite_frozen", "independent_of_the_proposal", "counts_toward_step_2"]) && ["implementation", "controlled-result"].includes(r.evidence.rung) && typeof r.evidence.suite_frozen === "boolean" && r.evidence.independent_of_the_proposal === false && r.evidence.counts_toward_step_2 === false, "evidence");
  need(r.dispute_route === null || (typeof r.dispute_route === "string" && /^https:\/\/[A-Za-z0-9./_-]{1,200}$/.test(r.dispute_route)), "dispute_route");
  const e = r.environment;
  need(only(e, ["node", "platform", "network_namespace", "repository_commit", "ci", "generated_at"]) && /^v[0-9]+\.[0-9]+\.[0-9]+$/.test(e.node) && isLabel(e.platform) && typeof e.network_namespace === "boolean" && (e.repository_commit === null || /^[0-9a-f]{40}$/.test(e.repository_commit)) && typeof e.ci === "boolean" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(e.generated_at), "environment");
  const COUNTS = ["n", "supported", "criteria_unmet", "inconclusive", "error", "unmapped"];
  need(Array.isArray(r.fixtures) && r.fixtures.every(f => {
    if (!only(f, ["path", "sha256", "cases", "table", "measures", "decisions"]) || !PATHLIKE(f.path) || !HEX64.test(f.sha256) || !int(f.cases)) return false;
    const tableOk = Array.isArray(f.table) && f.table.every(t => only(t, ["group", "label", ...COUNTS]) && isLabel(t.group) && isLabel(t.label) && COUNTS.every(k => int(t[k])));
    const m = f.measures;
    const measuresOk = only(m, ["false_acceptance", "false_rejection", "abstentions", "ambiguous_kept_separate", "errors", "unmapped"])
      && ["false_acceptance", "false_rejection"].every(k => only(m[k], ["numerator", "denominator"]) && int(m[k].numerator) && int(m[k].denominator))
      && only(m.abstentions, Object.keys(m.abstentions || {})) && Object.entries(m.abstentions).every(([k, v]) => isLabel(k) && int(v))
      && int(m.ambiguous_kept_separate) && int(m.errors) && int(m.unmapped);
    const decOk = Array.isArray(f.decisions) && f.decisions.every(d => only(d, ["id", "label", "outcome", "mapped", "error", "digest", "returned"]) && isCaseId(d.id) && isLabel(d.label)
      && ["supported", "criteria_unmet", "inconclusive", "error", "unmapped"].includes(d.mapped)
      && (d.outcome === undefined || (isLabel(d.outcome) && Object.hasOwn(r.outcome_map, d.outcome)))
      && (d.error === undefined || ["ERR_ACCESS_DENIED", "throw", "no_decision"].includes(d.error))
      && (d.digest === undefined || HEX8.test(d.digest)) && (d.returned === undefined || ["nothing", "unlisted-label"].includes(d.returned)));
    return tableOk && measuresOk && decOk;
  }), "fixtures");
  if (!p.length) need(r.opening === opening(r), "opening is not the fixed sentence");
  return p;
}

// ------------------------------------------------------------------ rendering

const ruleText = state => state.startsWith("refused: ") ? ` (${RULES[state.slice(9)]})` : "";

export function renderMarkdown(receipt) {
  const L = [];
  L.push(`# Receipt · ${receipt.proposal} · run \`${receipt.run}\``, "");
  L.push(receipt.opening, "", receipt.counts_note, "", receipt.names_note, "");
  L.push("Generated by `evaluation/evaluate.mjs`. The `.receipt.json` beside this file is the record; this page renders it from fixed text and the record's numbers, hashes and ids. Synthetic fixtures only; counts, not rates; the sample sizes are fictional and far too small for any interval. A receipt from an evaluator the proposal's own operator runs is never a reproduction.", "");
  L.push(`| Field | Value |`, `|---|---|`);
  L.push(`| State | \`${receipt.state}\`${ruleText(receipt.state)} · outcome \`${receipt.outcome}\` |`);
  L.push(`| Stages | ${receipt.stages.map(s => `${s.stage} \`${s.state}\``).join(" → ")} |`);
  L.push(`| Claim | ${receipt.claim ? `\`${receipt.claim}\`` : "not named in run.json"} |`);
  const who = receipt.submitter;
  L.push(`| Submitter's trailers | ${who === null ? "not recorded in this receipt" : [...who.operator.map(v => `\`Operator: ${v}\``), ...who.agent.map(v => `\`Agent: ${v}\``), ...(who.not_repeated ? [`${who.not_repeated} not repeated (not a short plain name, or more than ten)`] : [])].join(", ") || "none in the commits"} |`);
  L.push(`| Suite | \`${receipt.suite.id}\` · version ${receipt.suite.version || "none"} · frozen: ${receipt.suite.frozen ? "yes" : "no"} |`);
  L.push(`| Build | folder sha256 \`${receipt.build.folder_sha256}\` (${receipt.build.files} files, ${receipt.build.bytes} bytes, receipts/ and Markdown excluded) |`);
  L.push(`| Method | \`${receipt.method.module}\` export \`${receipt.method.export}\` · sha256 ${receipt.method.sha256 ? `\`${receipt.method.sha256}\`` : "not read"} |`);
  L.push(`| Evaluator | \`${receipt.evaluator.path}\` · sha256 \`${receipt.evaluator.sha256}\` |`);
  L.push(`| Seeds | ${receipt.seeds.join(", ")} (Math.random in the child) |`);
  const b = receipt.bounds;
  const yn = v => (v ? "allowed" : "denied");
  L.push(`| Bounds | ${b.smoke_timeout_ms} ms smoke, ${b.suite_timeout_ms} ms per fixture · heap ${b.heap_mb} MB · file writes ${yn(b.fs_write)} · network ${yn(b.network)} · child processes ${yn(b.child_processes)} · workers ${yn(b.workers)} · folder at most ${b.max_folder_bytes} bytes, fixture at most ${b.max_fixture_bytes} bytes |`);
  L.push(`| Outcome map | ${Object.entries(receipt.outcome_map).map(([k, v]) => `\`${k}\` → \`${v}\``).join(", ")} |`);
  L.push(`| Evidence | rung \`${receipt.evidence.rung}\`; suite frozen: ${receipt.evidence.suite_frozen ? "yes" : "no"}; independent of the proposal: no; counts toward release policy step 2: no |`);
  L.push(`| Dispute route | ${receipt.dispute_route ? receipt.dispute_route : "pending"} |`);
  const e = receipt.environment;
  L.push(`| Environment | Node ${e.node} on ${e.platform}; network namespace: ${e.network_namespace ? "none" : "host (permission model only)"}; repository commit ${e.repository_commit ? `\`${e.repository_commit}\`` : "unknown"}; CI: ${e.ci ? "yes" : "no"}; generated ${e.generated_at} |`);
  L.push("");
  if (receipt.failures.length) {
    L.push(`## Failures`, "", `| Stage | Fixture | Code |`, `|---|---|---|`);
    for (const f of receipt.failures) L.push(`| ${f.stage} | ${f.fixture ? `\`${f.fixture}\`` : "-"} | \`${f.code}\` |`);
    L.push("");
  }
  for (const f of receipt.fixtures) {
    L.push(`## Fixture \`${f.path}\` · ${f.cases} cases · sha256 \`${f.sha256}\``, "");
    L.push(`| Group | Label | n | supported | criteria_unmet | inconclusive | error | unmapped |`, `|---|---|---:|---:|---:|---:|---:|---:|`);
    for (const r of f.table) L.push(`| ${r.group} | ${r.label} | ${r.n} | ${r.supported} | ${r.criteria_unmet} | ${r.inconclusive} | ${r.error} | ${r.unmapped} |`);
    L.push("");
    const m = f.measures;
    L.push(`| Measure (release policy step 4, in shape) | Value |`, `|---|---|`);
    L.push(`| False acceptance | ${m.false_acceptance.numerator} of ${m.false_acceptance.denominator} ${MEASURE_DEFINITIONS.false_acceptance} |`);
    L.push(`| False rejection | ${m.false_rejection.numerator} of ${m.false_rejection.denominator} ${MEASURE_DEFINITIONS.false_rejection} |`);
    L.push(`| Abstentions | ${Object.entries(m.abstentions).filter(([k]) => k !== "total").map(([k, v]) => `${k} ${v}`).join(", ")}; total ${m.abstentions.total} |`);
    L.push(`| Ambiguous cases kept out of both rates | ${m.ambiguous_kept_separate} |`);
    L.push(`| Errors / unmapped outcomes | ${m.errors} / ${m.unmapped} |`);
    L.push(`| Not measurable from fixtures | ${NOT_MEASURABLE.join(", ")} |`);
    L.push("");
    L.push(`<details><summary>Per-case decisions (${f.decisions.length})</summary>`, "", `| id | label | outcome | mapped |`, `|---|---|---|---|`);
    for (const d of f.decisions) L.push(`| ${d.id} | ${d.label} | ${d.error ? `error: ${d.error}` : d.outcome ? d.outcome : d.digest ? `unmapped, sha256 ${d.digest}…` : `unmapped (${d.returned})`} | ${d.mapped} |`);
    L.push("", `</details>`, "");
  }
  return L.join("\n");
}

// ------------------------------------------------------------------ failure rows (REG-10)

export const FAILURES_DIR = join(REPO_ROOT, "registry", "failures");

export function receiptPaths(dir, run) {
  const base = join(dir, "receipts", `${run.name}.receipt`);
  return { json: base + ".json", md: base + ".md" };
}

// A failed receipt's row is found by its lineage: the receipt path and the build digest.
export function findFailureRow(receiptRel, build, failuresDir = FAILURES_DIR) {
  if (!existsSync(failuresDir) || typeof build !== "string") return null;
  for (const n of readdirSync(failuresDir)) {
    if (!n.endsWith(".md") || n === "README.md") continue;
    const t = readFileSync(join(failuresDir, n), "utf8");
    if (t.includes(`\`${receiptRel}\``) && t.includes(build)) return join(failuresDir, n);
  }
  return null;
}

// The row is written from the receipt alone, in the §5a failures schema; every value is a field
// of the receipt or a fixed sentence here.
export function renderFailureRow(receipt, receiptRel, date) {
  const rid = `failures-${date}-${receipt.proposal}-${receipt.run}-${receipt.build.folder_sha256.slice(0, 8)}`;
  const first = receipt.failures[0] || { code: "no_result" };
  const reason = FAILURE_REASON[first.code] || "unknown";
  const cell = s => String(s).replace(/\|/g, "\\|");
  const rows = [
    ["id", `\`${rid}\``], ["date", date],
    ["author", "written by `evaluation/evaluate.mjs` from the receipt; no person or agent wrote this row. " + receipt.names_note],
    ["rung", `\`${receipt.evidence.rung}\``],
    ["bears_on", receipt.claim ? `\`${receipt.claim}\`; proposal \`${receipt.proposal}\`` : `proposal \`${receipt.proposal}\``],
    ["lineage", `\`${receiptRel}\`, build \`${receipt.build.folder_sha256}\``],
    ["status", "`recorded`"],
    ["what_failed", `\`proposals/${receipt.proposal}/${receipt.method.module}\` export \`${receipt.method.export}\`, sha256 ${receipt.method.sha256 ? `\`${receipt.method.sha256}\`` : "not read"}`],
    ["expected", "state `ran` at every stage"],
    ["observed", `state \`${receipt.state}\`; stages ${receipt.stages.map(s => `${s.stage} \`${s.state}\``).join(", ")}; ${receipt.failures.map(f => `${f.stage}${f.fixture ? ` \`${f.fixture}\`` : ""} \`${f.code}\``).join("; ")}`],
    ["conditions", `suite \`${receipt.suite.id}\` (${receipt.suite.frozen ? receipt.suite.version : "not frozen"}); fixtures ${receipt.fixtures.length ? receipt.fixtures.map(f => `\`${f.path}\``).join(", ") : "none completed"}; bounds as in the receipt; evaluator sha256 \`${receipt.evaluator.sha256}\``],
    ["reason", `\`${reason}\`: ${Object.hasOwn(RULES, first.code) ? `rule ${first.code}, ${RULES[first.code]}` : `run code \`${first.code}\``}.`],
    ["salvage", "none recorded by the evaluator"],
    ["next", "The author may revise and re-run; a later receipt with state `ran` supersedes this row by a link here. A dispute goes to the route named in the receipt."],
  ];
  return { id: rid, text: [`# Failures · ${receipt.proposal} run \`${receipt.run}\` did not complete`, "", "| Field | Value |", "|---|---|", ...rows.map(([k, v]) => `| ${k} | ${cell(v)} |`)].join("\n") + "\n" };
}

// The new row is listed in the registry's index, after the last row there, when the index exists.
export function listFailureRow(row, receipt, failuresDir) {
  const index = join(failuresDir, "README.md");
  if (!existsSync(index)) return;
  const lines = readFileSync(index, "utf8").split("\n");
  if (lines.some(l => l.includes(`(./${row.id}.md)`))) return;
  const last = lines.findLastIndex(l => l.startsWith("| [`failures-"));
  if (last < 0) return;
  lines.splice(last + 1, 0, `| [\`${row.id}\`](./${row.id}.md) | \`${receipt.evidence.rung}\` | \`recorded\` | ${receipt.proposal} run ${receipt.run} did not complete |`);
  writeFileSync(index, lines.join("\n"));
}

// Check mode asks whether the record is true, not whether the candidate did well: a failed run
// with its receipt and its failure row in place is a complete record and passes (REG-10).
// Mode: "dry" | "write" | "check" | "json". Returns { receipts, problems } for one proposal folder.
export function processProposal(dir, mode = "dry", { failuresDir = FAILURES_DIR, date = new Date().toISOString().slice(0, 10) } = {}) {
  const manifest = readManifest(dir);
  const out = { dir: rel(dir), receipts: [], problems: [] };
  if (!manifest) { out.skipped = "no run.json"; return out; }
  for (const run of manifest.runs) {
    const receipt = buildReceipt(dir, run, manifest);
    const paths = receiptPaths(dir, run);
    const item = { run: run.name, receipt, json: rel(paths.json), md: rel(paths.md) };
    out.receipts.push(item);
    const shape = validateReceipt(receipt);
    if (shape.length) out.problems.push(`${rel(dir)} run "${run.name}": the receipt fails its own schema: ${shape.join(", ")}`);
    if (receipt.outcome === "failed" && mode !== "check") out.problems.push(`${rel(dir)} run "${run.name}": state ${receipt.state} (${receipt.failures.map(f => f.code).join(", ")})`);
    if ((mode === "write" || mode === "check") && [dirname(paths.json), paths.json, paths.md].some(isLink)) {
      out.problems.push(`${rel(dir)} run "${run.name}": receipts/ or a receipt in it is a link; nothing was read or written there (E-07)`);
      continue;
    }
    if (mode === "write") {
      mkdirSync(dirname(paths.json), { recursive: true });
      writeFileSync(paths.json, stable(receipt));
      writeFileSync(paths.md, renderMarkdown(receipt) + "\n");
      item.written = true;
      if (receipt.outcome === "failed" && !findFailureRow(rel(paths.json), receipt.build.folder_sha256, failuresDir)) {
        const row = renderFailureRow(receipt, rel(paths.json), date);
        mkdirSync(failuresDir, { recursive: true });
        writeFileSync(join(failuresDir, `${row.id}.md`), row.text);
        listFailureRow(row, receipt, failuresDir);
        item.failure_row = rel(join(failuresDir, `${row.id}.md`));
      }
    }
    if (mode === "check") {
      if (!existsSync(paths.json)) { out.problems.push(`${rel(paths.json)} is missing: run \`node evaluation/evaluate.mjs --write ${rel(dir)}\` and commit the receipt`); continue; }
      let committed;
      try { committed = JSON.parse(readFileSync(paths.json, "utf8")); } catch { out.problems.push(`${rel(paths.json)} is not valid JSON`); continue; }
      const cshape = validateReceipt(committed);
      if (cshape.length) out.problems.push(`${rel(paths.json)} fails the receipt schema: ${cshape.join(", ")}`);
      if (stable(comparable(committed)) !== stable(comparable(receipt))) {
        out.problems.push(`${rel(paths.json)} differs from what the code and fixtures produce now; re-run \`--write\` and commit, or explain the change`);
      }
      if (!existsSync(paths.md)) out.problems.push(`${rel(paths.md)} is missing`);
      else if (!cshape.length && readFileSync(paths.md, "utf8") !== renderMarkdown(committed) + "\n") out.problems.push(`${rel(paths.md)} does not render the committed ${basename(paths.json)}`);
      if (!cshape.length && committed.outcome === "failed" && !findFailureRow(rel(paths.json), committed.build.folder_sha256, failuresDir)) {
        out.problems.push(`REG-10: ${rel(paths.json)} records a failed run and no row under registry/failures/ names it; automatic promotion pauses until it exists`);
      }
      item.checked = true;
    }
  }
  return out;
}

// Folders executed when none is named, which is what the workflow does. evaluation/admitted.json, a
// trusted path, names each folder with the build a maintainer read. Merging a proposal does not by
// itself run it, and a listed folder whose code or fixtures changed since is not run either.
export function admitted(root = REPO_ROOT) {
  const { proposals } = JSON.parse(readFileSync(join(root, "evaluation", "admitted.json"), "utf8"));
  return proposals.map(({ folder, build_sha256 }) => {
    if (!isLabel(folder) || !HEX64.test(build_sha256)) throw new TypeError(`evaluation/admitted.json: every entry needs a proposal folder name and the sha256 of its build`);
    const dir = join(root, "proposals", folder);
    const found = existsSync(dir) ? buildIdentity(dir).folder_sha256 : null;
    return { folder, dir, build_sha256, found, matches: found === build_sha256 };
  });
}

export function proposalDirs(root = REPO_ROOT) {
  const base = join(root, "proposals");
  if (!existsSync(base)) return [];
  return readdirSync(base).map(n => join(base, n)).filter(p => statSync(p).isDirectory()).sort();
}

function printTable(item) {
  const r = item.receipt;
  console.log(`\n== ${r.proposal} · run ${r.run} · ${r.method.module}#${r.method.export} · ${r.state}`);
  for (const f of r.failures) console.log(`   failure at ${f.stage}${f.fixture ? ` on ${f.fixture}` : ""}: ${f.code}`);
  for (const f of r.fixtures) {
    console.log(`-- ${f.path} (${f.cases} cases)`);
    console.table(f.table.map(({ group, label, n, supported, criteria_unmet, inconclusive, error, unmapped }) => ({ group, label, n, supported, criteria_unmet, inconclusive, error, unmapped })));
    const m = f.measures;
    console.log(`   false acceptance ${m.false_acceptance.numerator}/${m.false_acceptance.denominator} · false rejection ${m.false_rejection.numerator}/${m.false_rejection.denominator} · abstentions ${m.abstentions.total} · ambiguous kept separate ${m.ambiguous_kept_separate}`);
  }
}

function main(argv) {
  const flags = new Set(argv.filter(a => a.startsWith("--")));
  const folders = argv.filter(a => !a.startsWith("--"));
  const modes = ["--write", "--check", "--json"].filter(f => flags.has(f));
  const unknown = [...flags].filter(f => !["--write", "--check", "--json"].includes(f));
  if (modes.length > 1 || unknown.length) { console.error("usage: node evaluation/evaluate.mjs [--write|--check|--json] [proposals/<slug> ...]"); return 2; }
  const mode = modes.length ? modes[0].slice(2) : "dry";
  // A folder named on the command line is executed as it is: that is a person's own decision, and how
  // a maintainer gets the receipt of a build before listing it. The workflow names none.
  let dirs = folders.map(f => resolve(f));
  const changed = [];
  if (!folders.length) {
    let list;
    try { list = admitted(); } catch (e) { console.error(`evaluate: ${e.message}`); return 2; }
    dirs = list.filter(x => x.matches).map(x => x.dir);
    for (const x of list) if (!x.matches) changed.push(`proposals/${x.folder}: not executed; evaluation/admitted.json lists build ${x.build_sha256} and the folder is ${x.found || "missing"}. A maintainer reads the change, then lists the new build.`);
  }
  for (const d of dirs) if (!existsSync(d) || !statSync(d).isDirectory()) { console.error(`evaluate: no such folder ${d}`); return 2; }
  const results = [];
  for (const d of dirs) {
    try { results.push(processProposal(d, mode)); }
    catch (e) { if (e instanceof TypeError) { console.error(`evaluate: ${e.message}`); return 2; } throw e; }
  }
  const problems = [...changed, ...results.flatMap(r => r.problems)];
  const executed = results.filter(r => !r.skipped);
  // --json is the run job's artifact: the fresh receipts only, nothing from the problems text.
  if (mode === "json") { console.log(stable({ schema: "rpo.run-result/1", receipts: results.flatMap(r => r.receipts.map(i => i.receipt)) }).trimEnd()); for (const c of changed) console.error(`evaluate: ${c}`); return changed.length ? 1 : 0; }
  for (const r of results) {
    if (r.skipped) { console.log(`-- ${r.dir}: ${r.skipped}; no receipt (a proposal opts in by adding run.json, see evaluation/README.md)`); continue; }
    for (const item of r.receipts) { printTable(item); if (item.written) console.log(`   wrote ${item.json} and ${item.md}`); if (item.failure_row) console.log(`   wrote failure row ${item.failure_row}`); if (item.checked) console.log(`   checked against ${item.json}`); }
  }
  if (!folders.length) for (const d of proposalDirs()) if (!dirs.includes(d) && !changed.some(c => c.startsWith(`${rel(d)}:`)) && existsSync(join(d, "run.json"))) console.log(`-- ${rel(d)}: not executed, not listed in evaluation/admitted.json`);
  for (const p of problems) console.log(`\nPROBLEM: ${p}`);
  console.log(`\nevaluate: ${executed.length} proposal folder${executed.length === 1 ? "" : "s"} with a manifest, ${results.length - executed.length} without, ${problems.length} problem${problems.length === 1 ? "" : "s"}${mode === "check" ? " (check mode)" : mode === "write" ? " (receipts written)" : " (dry run; nothing written)"}.`);
  return problems.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
