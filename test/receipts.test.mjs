import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  RECEIPT_SCHEMA, buildReceipt, comparable, executeFixture, processProposal, readManifest, renderMarkdown
} from "../evaluation/evaluate.mjs";

const root = new URL("../", import.meta.url);
const first = new URL("proposals/composed-reply-attestation/", root).pathname;
const cli = (...args) => spawnSync(process.execPath, ["evaluation/evaluate.mjs", ...args], { cwd: root, encoding: "utf8" });

// A throwaway proposal folder with a method module and a fixture, so the sandbox can be tested
// without touching a real proposal. Everything in it is invented.
function scratch(moduleSource, cases = [{ id: "c1", group: "g", label: "human", x: 1 }, { id: "c2", group: "g", label: "automated", x: 0 }]) {
  const dir = mkdtempSync(join(tmpdir(), "rpo-receipt-"));
  const folder = join(dir, "scratch-proposal");
  mkdirSync(join(folder, "fixtures"), { recursive: true });
  writeFileSync(join(folder, "fixtures", "method.mjs"), moduleSource);
  writeFileSync(join(folder, "fixtures", "cases.json"), JSON.stringify({ cases }));
  writeFileSync(join(folder, "run.json"), JSON.stringify({
    schema: "rpo.run/1",
    runs: [{ name: "m", module: "fixtures/method.mjs", export: "decide", fixtures: ["fixtures/cases.json"], label_field: "label",
      outcomes: { yes: "supported", no: "criteria_unmet", maybe: "inconclusive" } }]
  }));
  return { dir, folder };
}

test("the first proposal's receipt reproduces its stated figures in the sandbox", () => {
  const manifest = readManifest(first);
  assert.equal(manifest.runs.length, 1);
  const receipt = buildReceipt(first, manifest.runs[0]);
  assert.equal(receipt.schema, RECEIPT_SCHEMA);
  assert.equal(receipt.failed, undefined);
  const [own, critique] = receipt.fixtures;
  assert.equal(own.cases, 16);
  assert.deepEqual([own.measures.false_acceptance.numerator, own.measures.false_acceptance.denominator], [1, 4]);
  assert.deepEqual([own.measures.false_rejection.numerator, own.measures.false_rejection.denominator], [1, 10]);
  assert.equal(own.measures.abstentions.total, 2);
  assert.equal(own.measures.ambiguous_kept_separate, 2);
  assert.deepEqual([critique.measures.false_acceptance.numerator, critique.measures.false_acceptance.denominator], [10, 10]);
  assert.deepEqual([critique.measures.false_rejection.numerator, critique.measures.false_rejection.denominator], [6, 8]);
  for (const f of receipt.fixtures) {
    assert.equal(f.measures.errors, 0);
    assert.equal(f.measures.unmapped, 0);
    assert.equal(f.table.reduce((n, r) => n + r.n, 0), f.cases);
    assert.match(f.sha256, /^[0-9a-f]{64}$/);
  }
  assert.equal(receipt.evidence.independent_of_the_proposal, false);
});

test("the committed receipts match a fresh execution (what CI checks)", () => {
  const out = processProposal(first, "check");
  assert.deepEqual(out.problems, []);
  const committed = JSON.parse(readFileSync(join(first, "receipts", "r0.receipt.json"), "utf8"));
  assert.equal(readFileSync(join(first, "receipts", "r0.receipt.md"), "utf8"), renderMarkdown(committed) + "\n");
});

test("two executions of the same code and fixtures are identical outside the environment block", () => {
  const run = readManifest(first).runs[0];
  assert.deepEqual(comparable(buildReceipt(first, run)), comparable(buildReceipt(first, run)));
});

test("a method that spawns a process is refused by the sandbox and the receipt records the failure", () => {
  const { dir, folder } = scratch(`import { execFileSync } from "node:child_process";\nexecFileSync(process.execPath, ["-v"]);\nexport const decide = () => "yes";\n`);
  try {
    const out = processProposal(folder, "dry");
    assert.equal(out.receipts.length, 1);
    assert.equal(out.receipts[0].receipt.failed.error, "ERR_ACCESS_DENIED");
    assert.equal(out.problems.length, 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a method that reads outside its folder is refused", () => {
  const { dir, folder } = scratch(`import { readFileSync } from "node:fs";\nexport const decide = () => { readFileSync("${join(root.pathname, "package.json")}", "utf8"); return "yes"; };\n`);
  try {
    const result = executeFixture(folder, readManifest(folder).runs[0], "fixtures/cases.json");
    assert.deepEqual(result.decisions.map(d => d.error), ["ERR_ACCESS_DENIED", "ERR_ACCESS_DENIED"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("an outcome word the manifest does not map is counted as unmapped, not silently dropped", () => {
  const { dir, folder } = scratch(`export const decide = (c) => c.x ? "yes" : "perhaps";\n`);
  try {
    const receipt = buildReceipt(folder, readManifest(folder).runs[0]);
    assert.equal(receipt.fixtures[0].measures.unmapped, 1);
    assert.equal(receipt.fixtures[0].measures.false_acceptance.numerator, 0);
    assert.equal(receipt.fixtures[0].table.find(r => r.label === "automated").unmapped, 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a missing export is a named failure", () => {
  const { dir, folder } = scratch(`export const other = 1;\n`);
  try {
    const result = executeFixture(folder, readManifest(folder).runs[0], "fixtures/cases.json");
    assert.equal(result.error, "export_missing");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("check mode reports a missing receipt and a tampered one", () => {
  const { dir, folder } = scratch(`export const decide = (c) => c.x ? "yes" : "no";\n`);
  try {
    assert.match(processProposal(folder, "check").problems[0], /is missing/);
    processProposal(folder, "write");
    assert.deepEqual(processProposal(folder, "check").problems, []);
    const file = join(folder, "receipts", "m.receipt.json");
    const receipt = JSON.parse(readFileSync(file, "utf8"));
    receipt.fixtures[0].measures.false_acceptance.numerator = 1;
    writeFileSync(file, JSON.stringify(receipt, null, 2) + "\n");
    const problems = processProposal(folder, "check").problems;
    assert.ok(problems.some(p => /differs from what the code and fixtures produce now/.test(p)), problems.join("\n"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("manifests that point outside the folder, map to unknown outcomes or lack fields are rejected", () => {
  const { dir, folder } = scratch(`export const decide = () => "yes";\n`);
  try {
    const good = JSON.parse(readFileSync(join(folder, "run.json"), "utf8"));
    for (const patch of [
      r => { r.module = "../../package.json"; },
      r => { r.outcomes = { yes: "accepted" }; },
      r => { delete r.label_field; },
      r => { r.fixtures = []; },
      r => { r.name = "Not A Label"; },
    ]) {
      const bad = structuredClone(good);
      patch(bad.runs[0]);
      writeFileSync(join(folder, "run.json"), JSON.stringify(bad));
      assert.throws(() => readManifest(folder), TypeError);
    }
    writeFileSync(join(folder, "run.json"), JSON.stringify({ schema: "rpo.run/0", runs: good.runs }));
    assert.throws(() => readManifest(folder), TypeError);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a proposal without run.json is skipped, not failed", () => {
  const dir = mkdtempSync(join(tmpdir(), "rpo-receipt-"));
  try {
    const out = processProposal(dir, "check");
    assert.equal(out.skipped, "no run.json");
    assert.deepEqual(out.problems, []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("CLI: check mode is clean on the repository, usage errors exit 2", () => {
  const ok = cli("--check");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /0 problems \(check mode\)/);
  for (const args of [["--write", "--check"], ["--nope"], ["proposals/does-not-exist"]]) {
    const bad = cli(...args);
    assert.equal(bad.status, 2, args.join(" "));
  }
  const scripts = JSON.parse(readFileSync(new URL("package.json", root), "utf8")).scripts;
  assert.equal(scripts["check:receipts"], "node evaluation/evaluate.mjs --check");
});
