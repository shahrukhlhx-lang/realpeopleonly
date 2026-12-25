// Runs the trusted-paths step itself, taken from the workflow file, against a stubbed `gh` that
// answers from a made-up pull request. Each known way around the earlier list has a case here.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const workflows = join(root, ".github", "workflows");
const HEAD = "a".repeat(40);

// The body of the only `run: |` block in the workflow, without its indentation.
function step() {
  const lines = readFileSync(join(workflows, "trusted-paths.yml"), "utf8").split("\n");
  const at = lines.findIndex(l => /^\s+run: \|$/.test(l));
  assert.ok(at > 0, "the workflow has a run block");
  return lines.slice(at + 1).map(l => l.slice(10)).join("\n");
}

const hasJq = spawnSync("jq", ["--version"]).status === 0;
const skip = !hasJq && !process.env.GITHUB_ACTIONS && "needs jq";

function judge(files, { same = false, count = files.length, head = HEAD, apiFails = false, treeFails = false, tree = [], truncated = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "rpo-paths-"));
  try {
    writeFileSync(join(dir, "files.json"), JSON.stringify(files.map(f => (typeof f === "string" ? { filename: f } : f))));
    writeFileSync(join(dir, "pull.json"), JSON.stringify({ changed_files: count, head: { sha: head } }));
    writeFileSync(join(dir, "tree.json"), JSON.stringify({ sha: HEAD, truncated, tree: [
      { path: "registry", mode: "040000", type: "tree" }, { path: "registry/README.md", mode: "100644", type: "blob" },
      { path: "scripts/check-public.mjs", mode: "100755", type: "blob" }, ...tree
    ] }));
    writeFileSync(join(dir, "summary"), "");
    writeFileSync(join(dir, "gh"), `#!/bin/bash
[ -z "$STUB_FAILS" ] || exit 1
for query; do :; done
case "$*" in
  *"/files "*) jq -r "$query" "$STUB/files.json";;
  */git/trees/$HEAD_SHA\\?recursive=1\\ *) [ -z "$STUB_TREE_FAILS" ] || exit 1; jq -r "$query" "$STUB/tree.json";;
  *) jq -r "$query" "$STUB/pull.json";; esac
`);
    chmodSync(join(dir, "gh"), 0o755);
    const r = spawnSync("bash", ["-e", "-c", step()], { encoding: "utf8", env: {
      PATH: dir + delimiter + process.env.PATH, STUB: dir, STUB_FAILS: apiFails ? "1" : "", STUB_TREE_FAILS: treeFails ? "1" : "",
      REPO: "o/r", PR: "1", HEAD_SHA: HEAD, SAME_REPO: String(same), GITHUB_STEP_SUMMARY: join(dir, "summary")
    } });
    return { status: r.status, summary: readFileSync(join(dir, "summary"), "utf8"), stderr: r.stderr };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test("data files pass: proposal text, JSON fixtures, registry rows, a participant file", { skip }, () => {
  const r = judge([
    "proposals/new-idea/PROPOSAL.md", "proposals/composed-reply-attestation/CRITIQUE-someone.md",
    "proposals/new-idea/fixtures/cases.json", "registry/README.md", "registry/new-approach.md",
    "registry/hypotheses/hypotheses-2026-12-25-x.md", "participants/someone.md",
    { filename: "registry/b.md", previous_filename: "registry/a.md" }
  ]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.summary, /Only data files changed/);
});

const refused = {
  "SEC-13, a test file in a proposal folder": "proposals/x/x.test.mjs",
  "SEC-14, a file moved out of evaluation/": { filename: "proposals/x/notes.md", previous_filename: "evaluation/evaluate.mjs" },
  "a file moved into scripts/": { filename: "scripts/a.md", previous_filename: "registry/a.md" },
  ".npmrc at the root": ".npmrc",
  ".npmrc in a proposal": "proposals/x/.npmrc",
  "SEC-16, node_modules/.bin/node": "node_modules/.bin/node",
  "SEC-16, node_modules as a symlink": "node_modules",
  "node_modules in a proposal": "proposals/x/node_modules/a.md",
  "a folder replaced by a symlink": "test",
  "code in a proposal": "proposals/composed-reply-attestation/fixtures/run.mjs",
  "a run manifest, which names code to run": "proposals/composed-reply-attestation/run.json",
  "a nested package.json": "proposals/x/fixtures/package.json",
  "a workflow": ".github/workflows/dco.yml",
  "the evaluator": "evaluation/evaluate.mjs",
  "a test": "test/evaluate.test.mjs",
  "package.json": "package.json",
  "the leak gate's exceptions": "PUBLIC_ALLOWLIST",
  "the problem statement": "problem.md",
  "the proposal template": "proposals/TEMPLATE.md",
  "git attributes": ".gitattributes",
  "an environment file": ".env",
  "a hidden file with a data ending": "proposals/x/fixtures/.a.json",
  "a data path below another folder": "x/registry/a.md",
  "a newline in a name": "registry/a.md\nregistry/b.md",
  "a tab in a name": "registry/a.md\tregistry/b.md",
  "a data ending that is not the end": "registry/a.md\n",
  "a name outside ASCII": "registry/\u00e9.md"
};
for (const [what, file] of Object.entries(refused)) {
  test(`refused from another repository: ${what}`, { skip }, () => {
    const r = judge(["registry/fine.md", file]);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.summary, /changes more than data files/);
    assert.doesNotMatch(r.summary, /fine\.md/);
  });
}

test("a branch of this repository passes, and the summary lists what it changed", { skip }, () => {
  const r = judge(["evaluation/evaluate.mjs", "registry/fine.md"], { same: true });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.summary, /evaluation\/evaluate\.mjs/);
});

test("what cannot be judged is refused: short list, 3,000 files, no count, newer commit, API error", { skip }, () => {
  const ok = ["registry/a.md"];
  assert.equal(judge(ok).status, 0);
  assert.equal(judge(ok, { count: 2 }).status, 1);
  assert.equal(judge(Array.from({ length: 3000 }, (_, i) => `registry/a${i}.md`)).status, 1);
  assert.equal(judge(ok, { count: null }).status, 1);
  assert.equal(judge(ok, { head: "b".repeat(40) }).status, 1);
  assert.notEqual(judge(ok, { apiFails: true }).status, 0);
});

test("SEC-18, a link or a submodule under a data name is refused, by the mode in the commit's tree", { skip }, () => {
  const file = ["registry/x.md"];
  for (const mode of ["120000", "160000"]) {
    const r = judge(file, { tree: [{ path: "registry/x.md", mode }] });
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.summary, /symbolic links or submodules[^]*\n {4}registry\/x\.md\n/);
  }
  // Not on the changed list, and with a newline in the name: still refused, still one quoted line.
  const odd = judge(file, { tree: [{ path: "a\nb", mode: "120000" }, { path: "deep/er/link", mode: "120000" }] });
  assert.equal(odd.status, 1, odd.stderr);
  assert.match(odd.summary, /\n {4}a\\nb\n {4}deep\/er\/link\n/);
  assert.equal(judge(file, { truncated: true }).status, 1);
  assert.equal(judge(file, { truncated: null }).status, 1);
  assert.notEqual(judge(file, { treeFails: true }).status, 0);
  assert.equal(judge(file).status, 0);
});

test("SEC-19, names that tools load as instructions or configuration are refused in any letter case", { skip }, () => {
  const names = ["claude.md", "claude.local.md", "agent.md", "agents.md", "agents.override.md", "gemini.md", "qwen.md", "skill.md",
    "copilot-instructions.md", "review.instructions.md", "review.prompt.md", "reviewer.agent.md"];
  const paths = names.flatMap(n => [`registry/${n}`, `proposals/x/${n.toUpperCase().replace(/MD$/, "md")}`, `participants/${n[0].toUpperCase()}${n.slice(1)}`]);
  paths.push("proposals/x/fixtures/PACKAGE.json", "proposals/x/fixtures/Package-lock.json");
  const r = judge(["registry/fine.md", ...paths]);
  assert.equal(r.status, 1, r.stderr);
  assert.deepEqual(r.summary.split("\n").filter(l => l.startsWith("    ")).map(l => l.trim()), paths);
  assert.equal(judge(["registry/fine.md", "registry/Claude.md"]).status, 1);
  // Words that only contain one of those names are ordinary files.
  const fine = ["README.md", "PROPOSAL.md", "CRITIQUE-agents.md", "claude-critique.md", "agents-and-people.md", "skillful.md", "prompt.md"];
  assert.equal(judge(fine.map(n => `proposals/x/${n}`)).status, 0);
});

test("the check runs again when a pull request is pointed at another branch", () => {
  assert.match(readFileSync(join(workflows, "trusted-paths.yml"), "utf8"), /^\s+types: \[opened, synchronize, reopened, edited\]/m);
});

// The other half: nothing the list lets through is run by a workflow, and no workflow goes through
// a tool that takes its configuration or its programs from the tree.
const commands = file => readFileSync(join(workflows, file), "utf8").split("\n").filter(l => !/^\s*(#|- name:|name:)/.test(l)).join("\n");

test("no workflow uses a package manager, a local action or a bare node --test", () => {
  for (const file of readdirSync(workflows)) {
    const text = commands(file);
    assert.doesNotMatch(text, /\b(npm|npx|yarn|pnpm|corepack)\b(?!:)/, file);
    assert.doesNotMatch(text, /uses:\s*["']?\.\//, file);
    assert.doesNotMatch(text, /--test(?!\s+"?test\/)/, file);
  }
});

test("every action is pinned to a commit, and no checkout keeps its credentials", () => {
  for (const file of readdirSync(workflows)) {
    const steps = commands(file).split(/^\s*- /m).filter(step => /\buses:/.test(step));
    for (const step of steps) {
      assert.match(step, /\buses:\s*[\w./-]+@[0-9a-f]{40}(\s|$)/, `${file}: ${step.split("\n")[0]}`);
      if (/actions\/checkout@/.test(step)) assert.match(step, /persist-credentials:\s*false/, `${file}: checkout keeps its credentials`);
    }
  }
});

test("every file a workflow runs is one that another repository may not change", { skip }, () => {
  const run = new Set();
  for (const file of readdirSync(workflows)) {
    for (const m of commands(file).matchAll(/\b(?:node|sh|bash)\s+(?:--test\s+)?"?([\w.*-]+(?:\/[\w.*-]+)+)/g)) run.add(m[1]);
  }
  assert.ok(run.has("evaluation/compare.mjs") && run.has("scripts/check-public.mjs"), [...run].join(", "));
  for (const path of run) assert.equal(judge([path]).status, 1, path);
});

test("the evaluation workflow's commands do not run planted files", () => {
  const dir = mkdtempSync(join(tmpdir(), "rpo-planted-"));
  try {
    const put = (path, text) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), text); };
    cpSync(join(root, "evaluation"), join(dir, "evaluation"), { recursive: true });
    cpSync(join(root, "package.json"), join(dir, "package.json"));
    // One real test only: this file would start itself again.
    put("test/evaluate.test.mjs", readFileSync(join(root, "test", "evaluate.test.mjs"), "utf8"));
    const mark = `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(join(dir, "ran"))}, "");\n`;
    put("proposals/x/x.test.mjs", mark);
    put("proposals/x/evil.mjs", mark);
    put(".npmrc", "node-options=--import=./proposals/x/evil.mjs\n");
    put("node_modules/.bin/node", `#!/bin/sh\ntouch ${JSON.stringify(join(dir, "ran"))}\n`);
    chmodSync(join(dir, "node_modules/.bin/node"), 0o755);
    const runs = [...commands("evaluation.yml").matchAll(/^\s+- run: (.+)$/gm)].map(m => m[1]);
    assert.ok(runs.length >= 3);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    for (const line of runs) {
      const r = spawnSync("bash", ["-e", "-c", line], { cwd: dir, env, encoding: "utf8" });
      assert.equal(r.status, 0, line + "\n" + r.stdout + r.stderr);
    }
    assert.equal(existsSync(join(dir, "ran")), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
