// Harness for the composed-reply attestation method, rule version r0.
// Node 22, built-in modules only. Usage: node run.mjs [cases.json]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const path = process.argv[2] ?? join(here, "cases.json");
const { cases } = JSON.parse(readFileSync(path, "utf8"));

// Trial thresholds. They are the thing to attack, not the thing to trust.
const R0 = { minAckToSubmitMs: 250, minFirstInputToSubmitMs: 1500, maxAckToSubmitMs: 20 * 60 * 1000 };

export function decide(c, t = R0) {
  if (!c.rule_ack) return "abstain";                              // rule never shown or never acknowledged
  if (c.ack_to_submit_ms === null) return "abstain";
  if (c.ack_to_submit_ms > t.maxAckToSubmitMs) return "abstain";  // stale acknowledgement, ask again
  if (c.ack_to_submit_ms < t.minAckToSubmitMs) return "unsupported";
  if (c.first_input_to_submit_ms < t.minFirstInputToSubmitMs) return "unsupported";
  return "supported";
}

const rows = new Map();
for (const c of cases) {
  const d = decide(c);
  const key = `${c.group} (${c.label})`;
  const r = rows.get(key) ?? { n: 0, supported: 0, unsupported: 0, abstain: 0 };
  r.n++; r[d]++; rows.set(key, r);
}

const auto = cases.filter(c => c.label === "automated");
const human = cases.filter(c => c.label === "human");
const falseAccept = auto.filter(c => decide(c) === "supported").length;
const falseReject = human.filter(c => decide(c) === "unsupported").length;

console.log("rule r0  ·  fixture:", path);
console.table(Object.fromEntries(rows));
console.log(`false acceptance: ${falseAccept}/${auto.length} labelled automated attempts supported`);
console.log(`false rejection:  ${falseReject}/${human.length} labelled human attempts given a determinate rejection`);
console.log(`ambiguous ground truth kept separate: ${cases.filter(c => c.label === "ambiguous").length}`);
console.log("Sample sizes are fictional and far too small for any interval. This shows the shape of the report, not a result.");
