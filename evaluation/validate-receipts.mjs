// The receipt job's reader. It takes the run job's artifact (the output of
// `evaluate.mjs --json`) as hostile data: size-capped, parsed as JSON, every receipt checked
// against the closed schema by `validateReceipt`, and only then rendered from this repository's
// own template. It is run from a checkout of the base branch, never of the pull request.
//
//   node evaluation/validate-receipts.mjs <raw-result.json> [--summary <file>] [--commits <file> --head <sha>]
//
// --commits takes the pull request's commits as the API gives them, one JSON array [sha, message]
// per line. The submitter's trailers come from there and never from the artifact, which a run could
// have written: an artifact that already names a submitter is refused.
//
// Exit 0 when every receipt has the closed shape; 1 when any does not (the whole artifact is then
// `refused: schema` and nothing is rendered); 2 on usage error.
import { readFileSync, statSync, appendFileSync } from "node:fs";
import { renderMarkdown, submitterTrailers, validateReceipt } from "./evaluate.mjs";

export const MAX_ARTIFACT_BYTES = 1_000_000;

export function readArtifact(file) {
  if (statSync(file).size > MAX_ARTIFACT_BYTES) return { refused: "size" };
  let data;
  try { data = JSON.parse(readFileSync(file, "utf8")); } catch { return { refused: "json" }; }
  if (!data || data.schema !== "rpo.run-result/1" || !Array.isArray(data.receipts) || Object.keys(data).length !== 2) return { refused: "shape" };
  const problems = data.receipts.map((r, i) => ({ i, p: validateReceipt(r) })).filter(x => x.p.length);
  if (problems.length) return { refused: "schema", problems };
  if (data.receipts.some(r => r.submitter !== null)) return { refused: "submitter" };
  return { receipts: data.receipts };
}

// null when the list cannot be read, or does not end at the commit this run was for.
export function readTrailers(file, head) {
  try {
    const commits = readFileSync(file, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
    if (!commits.length || commits.at(-1)[0] !== head) return null;
    return submitterTrailers(commits.map(c => c[1]));
  } catch { return null; }
}

function main(argv) {
  const file = argv[0];
  const value = name => { const i = argv.indexOf(name); return i > 0 ? argv[i + 1] : undefined; };
  const summary = value("--summary"), commits = value("--commits");
  if (!file || file.startsWith("--")) { console.error("usage: node evaluation/validate-receipts.mjs <raw-result.json> [--summary <file>] [--commits <file> --head <sha>]"); return 2; }
  const out = readArtifact(file);
  const write = text => { if (summary) appendFileSync(summary, text + "\n"); else console.log(text); };
  if (out.refused) {
    write(`Receipt artifact: \`refused: ${out.refused}\`${out.problems ? ` (receipt ${out.problems.map(x => `${x.i}: ${x.p.join(", ")}`).join("; ")})` : ""}. Nothing rendered.`);
    return 1;
  }
  const submitter = commits ? readTrailers(commits, value("--head")) : null;
  if (commits && !submitter) { write("Receipt artifact: `refused: trailers`. The commit list could not be read or is not this run's; the run for the newest commit decides. Nothing rendered."); return 1; }
  for (const r of out.receipts) r.submitter = submitter;
  write(`Receipt artifact: ${out.receipts.length} receipt${out.receipts.length === 1 ? "" : "s"}, closed schema held. Staging mode: rendered here only, nothing committed or published.\n`);
  for (const r of out.receipts) write(renderMarkdown(r));
  return 0;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) process.exit(main(process.argv.slice(2)));
