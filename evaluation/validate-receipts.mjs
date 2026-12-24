// The receipt job's reader. It takes the run job's artifact (the output of
// `evaluate.mjs --json`) as hostile data: size-capped, parsed as JSON, every receipt checked
// against the closed schema by `validateReceipt`, and only then rendered from this repository's
// own template. It is run from a checkout of the base branch, never of the pull request.
//
//   node evaluation/validate-receipts.mjs <raw-result.json> [--summary <file>]
//
// Exit 0 when every receipt has the closed shape; 1 when any does not (the whole artifact is then
// `refused: schema` and nothing is rendered); 2 on usage error.
import { readFileSync, statSync, appendFileSync } from "node:fs";
import { renderMarkdown, validateReceipt } from "./evaluate.mjs";

export const MAX_ARTIFACT_BYTES = 1_000_000;

export function readArtifact(file) {
  if (statSync(file).size > MAX_ARTIFACT_BYTES) return { refused: "size" };
  let data;
  try { data = JSON.parse(readFileSync(file, "utf8")); } catch { return { refused: "json" }; }
  if (!data || data.schema !== "rpo.run-result/1" || !Array.isArray(data.receipts) || Object.keys(data).length !== 2) return { refused: "shape" };
  const problems = data.receipts.map((r, i) => ({ i, p: validateReceipt(r) })).filter(x => x.p.length);
  if (problems.length) return { refused: "schema", problems };
  return { receipts: data.receipts };
}

function main(argv) {
  const file = argv[0];
  const at = argv.indexOf("--summary");
  if (!file || file.startsWith("--")) { console.error("usage: node evaluation/validate-receipts.mjs <raw-result.json> [--summary <file>]"); return 2; }
  const out = readArtifact(file);
  const write = text => { if (at > 0 && argv[at + 1]) appendFileSync(argv[at + 1], text + "\n"); else console.log(text); };
  if (out.refused) {
    write(`Receipt artifact: \`refused: ${out.refused}\`${out.problems ? ` (receipt ${out.problems.map(x => `${x.i}: ${x.p.join(", ")}`).join("; ")})` : ""}. Nothing rendered.`);
    return 1;
  }
  write(`Receipt artifact: ${out.receipts.length} receipt${out.receipts.length === 1 ? "" : "s"}, closed schema held. Staging mode: rendered here only, nothing committed or published.\n`);
  for (const r of out.receipts) write(renderMarkdown(r));
  return 0;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) process.exit(main(process.argv.slice(2)));
