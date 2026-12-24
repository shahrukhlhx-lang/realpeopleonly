// Evaluation tools for the realpeopleonly public repository. Node 22, built-in modules only.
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
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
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

export const RUN_SCHEMA = "rpo.run/1";
export const RECEIPT_SCHEMA = "rpo.receipt/1";
export const MAPPED_OUTCOMES = outcomes;            // supported · criteria_unmet · inconclusive
export const RUN_TIMEOUT_MS = 30_000;
export const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, "..");

const sha256 = buffer => createHash("sha256").update(buffer).digest("hex");
const rel = p => relative(REPO_ROOT, p).split("\\").join("/");
const stable = value => JSON.stringify(value, null, 2) + "\n";

// Manifest: proposals/<slug>/run.json. Every run names a module under the proposal folder, the
// exported function to call once per case, the fixtures to call it on, the field that carries
// the case label and the map from the method's own outcome words to the three evaluator outcomes.
export function readManifest(dir) {
  const file = join(dir, "run.json");
  if (!existsSync(file)) return null;
  let m;
  try { m = JSON.parse(readFileSync(file, "utf8")); } catch (e) { throw new TypeError(`${rel(file)}: not valid JSON (${e.message})`); }
  if (!m || typeof m !== "object" || m.schema !== RUN_SCHEMA || !Array.isArray(m.runs) || m.runs.length === 0) {
    throw new TypeError(`${rel(file)}: expected { "schema": "${RUN_SCHEMA}", "runs": [ ... ] } with at least one run`);
  }
  const names = new Set();
  for (const [i, run] of m.runs.entries()) {
    const at = `${rel(file)} run ${i + 1}`;
    if (!isLabel(run.name)) throw new TypeError(`${at}: "name" must be a lowercase label`);
    if (names.has(run.name)) throw new TypeError(`${at}: duplicate run name "${run.name}"`);
    names.add(run.name);
    for (const key of ["module", "export"]) if (typeof run[key] !== "string" || !run[key]) throw new TypeError(`${at}: "${key}" must be a nonempty string`);
    if (!Array.isArray(run.fixtures) || run.fixtures.length === 0 || !run.fixtures.every(f => typeof f === "string")) throw new TypeError(`${at}: "fixtures" must be a nonempty list of paths`);
    if (typeof run.label_field !== "string" || !run.label_field) throw new TypeError(`${at}: "label_field" must name the case field that carries the label`);
    if (!run.outcomes || typeof run.outcomes !== "object" || Array.isArray(run.outcomes) || Object.keys(run.outcomes).length === 0) throw new TypeError(`${at}: "outcomes" must map the method's outcome words to ${MAPPED_OUTCOMES.join(" | ")}`);
    for (const [word, mapped] of Object.entries(run.outcomes)) if (!MAPPED_OUTCOMES.includes(mapped)) throw new TypeError(`${at}: outcome "${word}" maps to "${mapped}", not one of ${MAPPED_OUTCOMES.join(" | ")}`);
    for (const p of [run.module, ...run.fixtures]) {
      const abs = resolve(dir, p);
      if (!abs.startsWith(resolve(dir) + "/") ) throw new TypeError(`${at}: "${p}" is outside the proposal folder`);
      if (!existsSync(abs)) throw new TypeError(`${at}: "${p}" does not exist`);
    }
  }
  return m;
}

// The loader runs inside the sandboxed child. It imports the method's module, calls the named
// export once per case and prints the decisions after a marker, so whatever the module prints
// on import (the first proposal's script prints its own table) is kept apart from the result.
const LOADER = `
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const MARK = "@@rpo-receipt@@";
const out = (o) => { process.stdout.write("\\n" + MARK + JSON.stringify(o) + "\\n"); };
try {
  const m = await import(pathToFileURL(process.env.RPO_MODULE).href);
  const fn = m[process.env.RPO_EXPORT];
  if (typeof fn !== "function") { out({ error: "export_missing", detail: process.env.RPO_EXPORT }); process.exit(0); }
  const data = JSON.parse(readFileSync(process.env.RPO_FIXTURE, "utf8"));
  const cases = Array.isArray(data) ? data : (data && Array.isArray(data.cases) ? data.cases : null);
  if (!cases) { out({ error: "fixture_shape", detail: "expected an array or an object with a cases array" }); process.exit(0); }
  const decisions = cases.map((c) => {
    try { const r = fn(c); return { id: c.id, outcome: r === undefined || r === null ? null : String(r) }; }
    catch (e) { return { id: c.id, error: e && e.code ? String(e.code) : "throw" }; }
  });
  out({ decisions });
} catch (e) { out({ error: e && e.code ? String(e.code) : "import_failed", detail: e && e.message ? e.message.split("\\n")[0] : "" }); }
`;

// The folder is resolved to its real path: the permission model compares real paths, and a
// temporary directory behind a symlink would otherwise be refused along with everything else.
export function sandboxFlags(dir) {
  return ["--permission", `--allow-fs-read=${realpathSync(resolve(dir))}`];
}

// Execute one (module, fixture) pair in the sandbox. Returns { decisions } or { error, detail }.
export function executeFixture(dir, run, fixture) {
  const real = realpathSync(resolve(dir));
  const env = { PATH: process.env.PATH, RPO_MODULE: join(real, run.module), RPO_EXPORT: run.export, RPO_FIXTURE: join(real, fixture) };
  const child = spawnSync(process.execPath, [...sandboxFlags(dir), "--input-type=module", "-e", LOADER],
    { cwd: real, env, encoding: "utf8", timeout: RUN_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  if (child.error) return { error: child.error.code === "ETIMEDOUT" ? "timeout" : "spawn_failed", detail: child.error.code || "" };
  const lines = (child.stdout || "").split("\n");
  const marked = lines.filter(l => l.startsWith("@@rpo-receipt@@"));
  if (marked.length !== 1) return { error: "no_result", detail: `exit ${child.status}; ${(child.stderr || "").trim().split("\n")[0] || ""}`.trim() };
  try { return JSON.parse(marked[0].slice("@@rpo-receipt@@".length)); } catch { return { error: "unparseable_result", detail: "" }; }
}

function readCases(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  return Array.isArray(data) ? data : data.cases;
}

// Table per fixture: one row per (group, label), counting the mapped outcomes and errors.
function tabulate(cases, decisions, run) {
  const rows = new Map();
  const byId = new Map(decisions.map(d => [d.id, d]));
  const list = [];
  for (const c of cases) {
    const d = byId.get(c.id) || { id: c.id, error: "no_decision" };
    const label = c[run.label_field] === undefined ? "unlabelled" : String(c[run.label_field]);
    let mapped;
    if (d.error) mapped = "error";
    else if (d.outcome !== null && Object.hasOwn(run.outcomes, d.outcome)) mapped = run.outcomes[d.outcome];
    else mapped = "unmapped";
    const key = `${c.group}\u0000${label}`;
    const row = rows.get(key) || { group: String(c.group), label, n: 0, supported: 0, criteria_unmet: 0, inconclusive: 0, error: 0, unmapped: 0 };
    row.n++; row[mapped]++; rows.set(key, row);
    list.push(d.error ? { id: String(c.id), label, error: d.error } : { id: String(c.id), label, outcome: d.outcome, mapped });
  }
  const table = [...rows.values()].sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label));
  const count = (label, mapped) => list.filter(x => x.label === label && x.mapped === mapped).length;
  const total = label => list.filter(x => x.label === label).length;
  const labels = [...new Set(list.map(x => x.label))].sort();
  const abstentions = Object.fromEntries(labels.map(l => [l, count(l, "inconclusive")]));
  abstentions.total = list.filter(x => x.mapped === "inconclusive").length;
  const measures = {
    // Release policy step 4, in shape only: counts with their denominators, never a rate without one.
    false_acceptance: { numerator: count("automated", "supported"), denominator: total("automated"), definition: "labelled automated cases mapped to supported" },
    false_rejection: { numerator: count("human", "criteria_unmet"), denominator: total("human"), definition: "labelled human cases mapped to criteria_unmet" },
    abstentions,
    ambiguous_kept_separate: total("ambiguous"),
    errors: list.filter(x => x.error).length,
    unmapped: list.filter(x => x.mapped === "unmapped").length,
    not_measurable_from_fixtures: ["abandonment", "appeals", "time_and_cost_by_group", "any_interval_or_rate_with_uncertainty"]
  };
  return { table, measures, decisions: list };
}

function repositoryCommit() {
  const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

// Build the receipt for one run: execute every fixture and assemble the record.
export function buildReceipt(dir, run) {
  const modulePath = resolve(dir, run.module);
  const fixtures = [];
  let failed = null;
  for (const f of run.fixtures) {
    const file = resolve(dir, f);
    const result = executeFixture(dir, run, f);
    if (result.error) { failed = { fixture: f, ...result }; break; }
    const cases = readCases(file);
    fixtures.push({ path: f, sha256: sha256(readFileSync(file)), cases: cases.length, ...tabulate(cases, result.decisions, run) });
  }
  const receipt = {
    schema: RECEIPT_SCHEMA,
    proposal: basename(resolve(dir)),
    run: run.name,
    method: { module: run.module, export: run.export, sha256: sha256(readFileSync(modulePath)) },
    label_field: run.label_field,
    outcome_map: run.outcomes,
    fixtures,
    evidence: {
      rung: "executable implementation run on synthetic fixtures chosen by the proposal",
      counts_not_rates: true,
      independent_of_the_proposal: false,
      note: "The fixtures are the proposal's own and the method's code is the thing under test; a reproduction by another operator on its own fixtures is a separate receipt. Nothing here is a measurement of real people."
    },
    environment: {
      node: process.version,
      platform: process.platform,
      sandbox: [...sandboxFlags(dir).map(f => f.replace(realpathSync(resolve(dir)), "<proposal folder>")), "no child processes, no file access outside the proposal folder; network is not restricted"],
      timeout_ms: RUN_TIMEOUT_MS,
      evaluator: "evaluation/evaluate.mjs",
      evaluator_sha256: sha256(readFileSync(fileURLToPath(import.meta.url))),
      repository_commit: repositoryCommit(),
      ci: process.env.GITHUB_ACTIONS === "true",
      generated_at: new Date().toISOString()
    }
  };
  if (failed) receipt.failed = failed;
  return receipt;
}

// Everything but the environment must be identical between two executions of the same code on the same fixtures.
export function comparable(receipt) {
  const { environment, ...rest } = receipt;
  return rest;
}

export function renderMarkdown(receipt) {
  const L = [];
  L.push(`# Receipt · ${receipt.proposal} · run \`${receipt.run}\``, "");
  L.push("Generated by `evaluation/evaluate.mjs`; the `.receipt.json` beside this file is the record and this page is a rendering of it. Synthetic fixtures only; counts, not rates. Sample sizes are fictional and far too small for any interval.", "");
  L.push(`| Field | Value |`, `|---|---|`);
  L.push(`| Method | \`${receipt.method.module}\` export \`${receipt.method.export}\` · sha256 \`${receipt.method.sha256}\` |`);
  L.push(`| Outcome map | ${Object.entries(receipt.outcome_map).map(([k, v]) => `\`${k}\` → \`${v}\``).join(", ")} |`);
  L.push(`| Evidence rung | ${receipt.evidence.rung}; independent of the proposal: ${receipt.evidence.independent_of_the_proposal ? "yes" : "no"} |`);
  L.push(`| Sandbox | ${receipt.environment.sandbox.map(s => `\`${s}\``).join(" · ")} |`);
  L.push(`| Environment | Node ${receipt.environment.node} on ${receipt.environment.platform}; evaluator sha256 \`${receipt.environment.evaluator_sha256}\`; repository commit ${receipt.environment.repository_commit ? `\`${receipt.environment.repository_commit}\`` : "unknown"}; CI: ${receipt.environment.ci ? "yes" : "no"}; generated ${receipt.environment.generated_at} |`);
  L.push("");
  if (receipt.failed) {
    L.push(`## Run failed`, "", `Fixture \`${receipt.failed.fixture}\`: \`${receipt.failed.error}\`${receipt.failed.detail ? ` (${receipt.failed.detail})` : ""}. No table was produced.`, "");
  }
  for (const f of receipt.fixtures) {
    L.push(`## Fixture \`${f.path}\` · ${f.cases} cases · sha256 \`${f.sha256}\``, "");
    L.push(`| Group | Label | n | supported | criteria_unmet | inconclusive | error | unmapped |`, `|---|---|---:|---:|---:|---:|---:|---:|`);
    for (const r of f.table) L.push(`| ${r.group} | ${r.label} | ${r.n} | ${r.supported} | ${r.criteria_unmet} | ${r.inconclusive} | ${r.error} | ${r.unmapped} |`);
    L.push("");
    const m = f.measures;
    L.push(`| Measure (release policy step 4, in shape) | Value |`, `|---|---|`);
    L.push(`| False acceptance | ${m.false_acceptance.numerator} of ${m.false_acceptance.denominator} ${m.false_acceptance.definition} |`);
    L.push(`| False rejection | ${m.false_rejection.numerator} of ${m.false_rejection.denominator} ${m.false_rejection.definition} |`);
    L.push(`| Abstentions | ${Object.entries(m.abstentions).filter(([k]) => k !== "total").map(([k, v]) => `${k} ${v}`).join(", ")}; total ${m.abstentions.total} |`);
    L.push(`| Ambiguous cases kept out of both rates | ${m.ambiguous_kept_separate} |`);
    L.push(`| Errors / unmapped outcomes | ${m.errors} / ${m.unmapped} |`);
    L.push(`| Not measurable from fixtures | ${m.not_measurable_from_fixtures.join(", ")} |`);
    L.push("");
    L.push(`<details><summary>Per-case decisions (${f.decisions.length})</summary>`, "", `| id | label | outcome | mapped |`, `|---|---|---|---|`);
    for (const d of f.decisions) L.push(`| ${d.id} | ${d.label} | ${d.error ? `error: ${d.error}` : d.outcome} | ${d.error ? "error" : d.mapped} |`);
    L.push("", `</details>`, "");
  }
  return L.join("\n");
}

export function receiptPaths(dir, run) {
  const base = join(dir, "receipts", `${run.name}.receipt`);
  return { json: base + ".json", md: base + ".md" };
}

// Mode: "dry" | "write" | "check" | "json". Returns { receipts, problems } for one proposal folder.
export function processProposal(dir, mode = "dry") {
  const manifest = readManifest(dir);
  const out = { dir: rel(dir), receipts: [], problems: [] };
  if (!manifest) { out.skipped = "no run.json"; return out; }
  for (const run of manifest.runs) {
    const receipt = buildReceipt(dir, run);
    const paths = receiptPaths(dir, run);
    const item = { run: run.name, receipt, json: rel(paths.json), md: rel(paths.md) };
    out.receipts.push(item);
    if (receipt.failed) out.problems.push(`${rel(dir)} run "${run.name}": execution failed on ${receipt.failed.fixture}: ${receipt.failed.error}${receipt.failed.detail ? ` (${receipt.failed.detail})` : ""}`);
    if (mode === "write" && !receipt.failed) {
      mkdirSync(dirname(paths.json), { recursive: true });
      writeFileSync(paths.json, stable(receipt));
      writeFileSync(paths.md, renderMarkdown(receipt) + "\n");
      item.written = true;
    }
    if (mode === "check") {
      if (!existsSync(paths.json)) { out.problems.push(`${rel(paths.json)} is missing: run \`node evaluation/evaluate.mjs --write ${rel(dir)}\` and commit the receipt`); continue; }
      let committed;
      try { committed = JSON.parse(readFileSync(paths.json, "utf8")); } catch { out.problems.push(`${rel(paths.json)} is not valid JSON`); continue; }
      if (stable(comparable(committed)) !== stable(comparable(receipt))) {
        out.problems.push(`${rel(paths.json)} differs from what the code and fixtures produce now; re-run \`--write\` and commit, or explain the change`);
      }
      if (!existsSync(paths.md)) out.problems.push(`${rel(paths.md)} is missing`);
      else if (readFileSync(paths.md, "utf8") !== renderMarkdown(committed) + "\n") out.problems.push(`${rel(paths.md)} does not render the committed ${basename(paths.json)}`);
      item.checked = true;
    }
  }
  return out;
}

export function proposalDirs(root = REPO_ROOT) {
  const base = join(root, "proposals");
  if (!existsSync(base)) return [];
  return readdirSync(base).map(n => join(base, n)).filter(p => statSync(p).isDirectory()).sort();
}

function printTable(item) {
  const r = item.receipt;
  console.log(`\n== ${r.proposal} · run ${r.run} · ${r.method.module}#${r.method.export}`);
  if (r.failed) { console.log(`   FAILED on ${r.failed.fixture}: ${r.failed.error} ${r.failed.detail || ""}`); return; }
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
  const dirs = folders.length ? folders.map(f => resolve(f)) : proposalDirs();
  for (const d of dirs) if (!existsSync(d) || !statSync(d).isDirectory()) { console.error(`evaluate: no such folder ${d}`); return 2; }
  const results = [];
  for (const d of dirs) {
    try { results.push(processProposal(d, mode)); }
    catch (e) { if (e instanceof TypeError) { console.error(`evaluate: ${e.message}`); return 2; } throw e; }
  }
  const problems = results.flatMap(r => r.problems);
  const executed = results.filter(r => !r.skipped);
  if (mode === "json") { console.log(stable({ proposals: results.map(r => ({ dir: r.dir, skipped: r.skipped, receipts: r.receipts.map(i => i.receipt) })), problems }).trimEnd()); return problems.length ? 1 : 0; }
  for (const r of results) {
    if (r.skipped) { console.log(`-- ${r.dir}: ${r.skipped}; no receipt (a proposal opts in by adding run.json, see evaluation/README.md)`); continue; }
    for (const item of r.receipts) { printTable(item); if (item.written) console.log(`   wrote ${item.json} and ${item.md}`); if (item.checked) console.log(`   checked against ${item.json}`); }
  }
  for (const p of problems) console.log(`\nPROBLEM: ${p}`);
  console.log(`\nevaluate: ${executed.length} proposal folder${executed.length === 1 ? "" : "s"} with a manifest, ${results.length - executed.length} without, ${problems.length} problem${problems.length === 1 ? "" : "s"}${mode === "check" ? " (check mode)" : mode === "write" ? " (receipts written)" : " (dry run; nothing written)"}.`);
  return problems.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
