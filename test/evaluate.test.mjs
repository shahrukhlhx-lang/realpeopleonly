import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evaluate } from "../evaluation/evaluate.mjs";

const root = new URL("../", import.meta.url);
const fixture = (path = "evaluation/fixtures/improvement.json") =>
  JSON.parse(readFileSync(new URL(path, root), "utf8"));
const run = (...args) =>
  spawnSync(process.execPath, ["evaluation/compare.mjs", ...args], { cwd: root, encoding: "utf8" });

test("counts every case including abstentions", () => {
  const result = evaluate(fixture());
  assert.equal(result.decision, "ready_for_replication");
  assert.deepEqual(result.reasons, []);
  assert.deepEqual(result.totals.human, {
    total: 6,
    baseline: { supported: 4, criteria_unmet: 1, inconclusive: 1 },
    candidate: { supported: 6, criteria_unmet: 0, inconclusive: 0 }
  });
  assert.equal(result.totals.automated.total, 4);
  assert.equal(result.totals.automated.candidate.inconclusive, 2);
  for (const section of [result.totals, ...result.groups]) {
    for (const data of [section.human, section.automated]) {
      for (const version of ["baseline", "candidate"]) {
        assert.equal(Object.values(data[version]).reduce((a, b) => a + b), data.total);
      }
    }
  }
});

test("an overall gain cannot hide a group losing access", () => {
  const result = evaluate(fixture("evaluation/fixtures/tradeoff.json"));
  assert.equal(result.decision, "hold");
  assert.equal(result.totals.human.candidate.supported, 5);
  assert.deepEqual(result.reasons, [
    { group: "assistive", reason: "fewer_humans_supported" },
    { group: "assistive", reason: "more_humans_rejected" }
  ]);
});

test("group order and case order do not affect results", () => {
  const input = fixture();
  const before = structuredClone(input);
  const first = evaluate(input);
  assert.deepEqual(input, before);
  assert.deepEqual(evaluate({ cases: input.cases.reverse() }), first);
});

test("an unchanged result stays on hold", () => {
  const input = fixture();
  for (const row of input.cases) row.candidate = row.baseline;
  assert.deepEqual(evaluate(input).reasons, [{ group: null, reason: "no_overall_human_gain" }]);
});

for (const [id, candidate, reason] of [
  ["assistive-4", "supported", "more_automation_supported"],
  ["assistive-4", "inconclusive", "more_automation_uncertain"],
  ["assistive-1", "inconclusive", "more_humans_uncertain"]
]) {
  test("detects " + reason, () => {
    const input = fixture();
    input.cases.find(row => row.id === id).candidate = candidate;
    const result = evaluate(input);
    assert.equal(result.decision, "hold");
    assert.ok(result.reasons.some(item => item.group === "assistive" && item.reason === reason));
  });
}

for (const participant of ["human", "automated"]) {
  test("a group missing " + participant + " cases cannot advance", () => {
    const input = fixture();
    input.cases = input.cases.filter(row => row.group !== "assistive" || row.participant !== participant);
    assert.deepEqual(evaluate(input).reasons, [{ group: "assistive", reason: "missing_comparison" }]);
  });
}

test("rejects malformed fixtures and unexpected fields without echoing the value", () => {
  const row = fixture().cases[0];
  for (const bad of [null, [], {}, { cases: "text" }, { cases: [] }, { cases: [row, row] },
    { cases: [row], unexpected: true }, { cases: [null] }]) {
    assert.throws(() => evaluate(bad), TypeError);
  }
  for (const patch of [{ id: "" }, { id: 99 }, { group: " " }, { participant: "unknown" },
    { baseline: "unknown" }, { candidate: undefined }, { notes: "private" }]) {
    assert.throws(() => evaluate({ cases: [{ ...row, ...patch }] }), /^TypeError: Invalid case at row 1\.$/);
  }
});

test("CLI distinguishes a valid hold from invalid input", () => {
  const path = "evaluation/fixtures/tradeoff.json";
  const result = run(path);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), evaluate(fixture(path)));
  for (const args of [[], ["README.md"], ["package.json"], ["missing.json"], [path, path]]) {
    const invalid = run(...args);
    assert.equal(invalid.status, 2);
    assert.equal(invalid.stdout, "");
    assert.ok(invalid.stderr.length > 0);
  }
});

test("the documented example command runs and reaches the documented decision", () => {
  const scripts = JSON.parse(readFileSync(new URL("package.json", root), "utf8")).scripts;
  assert.equal(scripts.example, "node evaluation/compare.mjs evaluation/fixtures/improvement.json");
  assert.equal(JSON.parse(run("evaluation/fixtures/improvement.json").stdout).decision, "ready_for_replication");
});
