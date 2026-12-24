// Critique run script for the composed-reply attestation method, rule version r0.
// Companion to CRITIQUE-rpo-research.md. Node 22, built-in modules only.
//
//   node critique-rpo-research.mjs                      runs both fixture files found beside it
//   node critique-rpo-research.mjs a.json b.json ...    runs the named fixture files
//
// It does not modify the proposal's run.mjs or its thresholds. Rule r0 is restated here
// (same three constants, same order of checks) so the critique can also evaluate a
// variant, r0 without the first-input threshold, which a method may not do to its own
// tests. If the proposal's run.mjs is present beside this file it is executed on each
// fixture as well, so the two implementations can be compared line by line.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const files = process.argv.length > 2
  ? process.argv.slice(2)
  : ["cases.json", "cases-critique-rpo-research.json"].map((f) => join(here, f)).filter(existsSync);

// Restated from run.mjs in the proposal (pull request #1), unchanged.
const R0 = { minAckToSubmitMs: 250, minFirstInputToSubmitMs: 1500, maxAckToSubmitMs: 20 * 60 * 1000 };
// The variant open question 1 asks about: drop the first-input threshold, keep the rest.
const R0_NO_FI = { ...R0, minFirstInputToSubmitMs: 0 };

export function decide(c, t = R0) {
  if (!c.rule_ack) return "abstain";
  if (c.ack_to_submit_ms === null) return "abstain";
  if (c.ack_to_submit_ms > t.maxAckToSubmitMs) return "abstain";
  if (c.ack_to_submit_ms < t.minAckToSubmitMs) return "unsupported";
  if (c.first_input_to_submit_ms < t.minFirstInputToSubmitMs) return "unsupported";
  return "supported";
}

// Fewest field edits that turn one case into "supported" under t: each field that is
// under its minimum is set to exactly the published minimum; a missing acknowledgement
// is set to true with ack_to_submit_ms at the minimum. Nothing else changes.
export function paceToPass(c, t = R0) {
  const edits = [];
  const n = { ...c };
  if (!n.rule_ack) { n.rule_ack = true; edits.push("rule_ack=true"); }
  if (n.ack_to_submit_ms === null || n.ack_to_submit_ms < t.minAckToSubmitMs) { n.ack_to_submit_ms = t.minAckToSubmitMs; edits.push(`ack_to_submit_ms=${t.minAckToSubmitMs}`); }
  if (n.ack_to_submit_ms > t.maxAckToSubmitMs) { n.ack_to_submit_ms = t.maxAckToSubmitMs; edits.push(`ack_to_submit_ms=${t.maxAckToSubmitMs}`); }
  if (n.first_input_to_submit_ms < t.minFirstInputToSubmitMs) { n.first_input_to_submit_ms = t.minFirstInputToSubmitMs; edits.push(`first_input_to_submit_ms=${t.minFirstInputToSubmitMs}`); }
  return { case: n, edits, decision: decide(n, t) };
}

function rates(cases, t) {
  const auto = cases.filter((c) => c.label === "automated");
  const human = cases.filter((c) => c.label === "human");
  const byGroup = new Map();
  for (const c of cases) {
    const key = `${c.group} (${c.label})`;
    const r = byGroup.get(key) ?? { n: 0, supported: 0, unsupported: 0, abstain: 0 };
    r.n++; r[decide(c, t)]++; byGroup.set(key, r);
  }
  return {
    byGroup,
    falseAccept: `${auto.filter((c) => decide(c, t) === "supported").length}/${auto.length}`,
    falseReject: `${human.filter((c) => decide(c, t) === "unsupported").length}/${human.length}`,
    abstain: cases.filter((c) => decide(c, t) === "abstain").length,
    ambiguous: cases.filter((c) => c.label === "ambiguous").length,
  };
}

function report(label, cases, t) {
  const r = rates(cases, t);
  console.log(`\n--- ${label}`);
  console.table(Object.fromEntries(r.byGroup));
  console.log(`false acceptance: ${r.falseAccept} labelled automated attempts supported`);
  console.log(`false rejection:  ${r.falseReject} labelled human attempts given a determinate rejection`);
  console.log(`abstentions: ${r.abstain} · ambiguous kept separate: ${r.ambiguous}`);
}

for (const path of files) {
  const { cases } = JSON.parse(readFileSync(path, "utf8"));
  console.log(`\n===== fixture: ${basename(path)} (${cases.length} cases)`);

  report("rule r0 (restated here)", cases, R0);
  report("variant: r0 without the first-input threshold", cases, R0_NO_FI);

  // Which cases does the first-input threshold decide on its own, i.e. which cases
  // change decision when it is removed?
  const flipped = cases.filter((c) => decide(c, R0) !== decide(c, R0_NO_FI));
  console.log(`\ncases whose decision is carried by the first-input threshold alone: ${flipped.length ? flipped.map((c) => `${c.id} (${c.label})`).join(", ") : "none"}`);

  // Open question 2: smallest change to the fixture that drives false acceptance to 100 percent.
  const auto = cases.filter((c) => c.label === "automated");
  const paced = auto.filter((c) => decide(c) !== "supported").map((c) => ({ id: c.id, ...paceToPass(c) }));
  const total = paced.reduce((n, p) => n + p.edits.length, 0);
  console.log(`\npacing the automated cases that r0 does not support: ${paced.length} case(s), ${total} field edit(s) in total`);
  for (const p of paced) console.log(`  ${p.id}: ${p.edits.join(", ")} -> ${p.decision}`);
  console.log(`false acceptance after pacing: ${auto.length}/${auto.length}`);

  // Reproduction hook: the proposal's own script on the same file, if it is beside us.
  const runMjs = join(here, "run.mjs");
  if (existsSync(runMjs)) {
    console.log(`\n--- proposal's run.mjs on the same fixture, unmodified:`);
    process.stdout.write(execFileSync(process.execPath, [runMjs, path], { encoding: "utf8" }));
  } else {
    console.log(`\n(run.mjs from the proposal is not beside this file; skipped the side-by-side run)`);
  }
}
console.log("\nSample sizes are fictional and far too small for any interval. This shows the shape of the report, not a result.");
