// The four registries beside the approaches (registry/<kind>/<id>.md): every row carries the
// common fields and its kind's fields, a status word its kind allows, a rung from the ladder,
// a file name equal to its id, and a failure reason from the fixed list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const COMMON = ["id", "date", "author", "rung", "bears_on", "lineage", "status", "next"];
const RUNGS = ["opinion", "consensus", "argument-with-assumptions", "implementation", "controlled-result", "independent-reproduction", "proof", "real-world"];
const KINDS = {
  failures: { fields: ["what_failed", "expected", "observed", "conditions", "reason", "salvage"], statuses: ["recorded", "salvaged", "superseded", "retired"] },
  hypotheses: { fields: ["statement", "assumptions", "would_confirm", "would_refute", "test"], statuses: ["open", "under_test", "supported", "refuted", "withdrawn", "retired"] },
  contradictions: { fields: ["parties", "conflict", "resolution_test", "resolved_by"], statuses: ["open", "resolved", "both_stand", "retired"] },
  "open-problems": { fields: ["question", "why_open", "what_an_answer_looks_like", "constraints", "claimed_by"], statuses: ["open", "in_progress", "answered", "dissolved", "retired"] },
};
const REASONS = ["measured_worse", "constraint_breached", "not_reproducible", "out_of_scope", "rights", "unknown"];

export function parseRow(text) {
  const fields = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^\| ([a-z_]+) \| (.*) \|$/);
    if (m && m[1] !== "field") fields[m[1]] = m[2].trim();
  }
  return fields;
}
const bare = v => (v || "").replace(/^`|`$/g, "");

for (const [kind, spec] of Object.entries(KINDS)) {
  test(`registry/${kind}: every row is complete and well-formed`, () => {
    const dir = join("registry", kind);
    assert.ok(existsSync(join(dir, "README.md")), `${dir}/README.md missing`);
    const files = readdirSync(dir).filter(f => f.endsWith(".md") && f !== "README.md");
    assert.ok(files.length > 0, `${dir} has no rows`);
    const index = readFileSync(join(dir, "README.md"), "utf8");
    for (const f of files) {
      const row = parseRow(readFileSync(join(dir, f), "utf8"));
      for (const k of [...COMMON, ...spec.fields]) assert.ok(row[k] && row[k].length, `${f}: missing ${k}`);
      assert.equal(bare(row.id), f.replace(/\.md$/, ""), `${f}: id is not the file name`);
      assert.match(bare(row.id), new RegExp(`^${kind}-\\d{4}-\\d{2}-\\d{2}-[a-z0-9-]+$`), `${f}: id shape`);
      assert.ok(RUNGS.includes(bare(row.rung)), `${f}: rung ${row.rung}`);
      assert.ok(spec.statuses.includes(bare(row.status)), `${f}: status ${row.status}`);
      if (kind === "failures") assert.ok(REASONS.includes((row.reason.match(/^`([a-z_]+)`/) || [])[1]), `${f}: reason must open with one of ${REASONS.join(", ")}`);
      if (kind === "hypotheses" && ["supported", "refuted"].includes(bare(row.status))) assert.match(row.test + " " + (row.result || ""), /receipt|failures-|REPRODUCTION/, `${f}: a flip cites a receipt, failure row or reproduction`);
      assert.ok(index.includes(`(./${f})`), `${f}: not listed in ${dir}/README.md`);
    }
  });
}
