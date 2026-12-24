import { readFileSync } from "node:fs";
import { evaluate } from "./evaluate.mjs";

function main(args) {
  if (args.length !== 1) {
    console.error("Usage: node evaluation/compare.mjs <fixture.json>");
    return 2;
  }
  let input;
  try {
    input = JSON.parse(readFileSync(args[0], "utf8"));
  } catch {
    console.error("Cannot read fixture as JSON.");
    return 2;
  }
  try {
    console.log(JSON.stringify(evaluate(input), null, 2));
    return 0;
  } catch (error) {
    console.error(error.message);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
