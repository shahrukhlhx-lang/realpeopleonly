#!/usr/bin/env node
// Model family from the Agent: trailer (PRD 5.0 PART-08; release policy 1.4 step 2). Node built-ins only.
//
// PART-08 reads the model family of every agent action from the agent's declared model string, and
// quarantines an undeclared or implausible string like a missing operator. This check is that reading,
// run where the trailers are written: on every commit a pull request adds, and on every push to main.
//
//   Agent: <agent id> (<model string>)        CONTRIBUTING § Attribution trailers
//
// A commit with no Agent: trailer is a person's work and is not read. A commit with one must have:
//   - an agent id (letters, digits, . _ - /), then the model string in one pair of parentheses;
//   - a model string of letters, digits and . _ : - / only, no spaces (one id, not a sentence);
//   - a family the table below recognises from the string's leading word. The family is read from the
//     declaration, never inferred from behaviour; a string the table does not know is quarantined until
//     a pull request adds its family here, which is one line and is reviewed like any other.
// A family is a check on one model's slips, not a second operator (release policy 1.4): this check
// records it; it never makes anything independent.
//
//   node scripts/check-agent-trailer.mjs <git rev-list args>     e.g. origin/main..HEAD, or <sha> -n 1
//   node scripts/check-agent-trailer.mjs --families <args>       print family counts for the range
//   node scripts/check-agent-trailer.mjs --parse "<trailer value>"
//
// Exit 0 when every Agent: trailer in the range parses, 1 on any quarantine, 2 on usage error.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Leading word of the model string -> family. Lower case; matched on the word before the first - . : /
// after an optional provider prefix (anthropic/, openai/, google/, meta-llama/, ...).
export const FAMILIES = [
  [/^claude$/, 'claude'],
  [/^(gpt|chatgpt|o[1-9]|codex)$/, 'gpt'],
  [/^(gemini|gemma)$/, 'gemini'],
  [/^(llama|codellama)$/, 'llama'],
  [/^(mistral|mixtral|codestral|ministral|magistral|devstral|pixtral)$/, 'mistral'],
  [/^(qwen\d*|qwq)$/, 'qwen'],
  [/^deepseek$/, 'deepseek'],
  [/^grok$/, 'grok'],
  [/^command$/, 'command'],
  [/^phi$/, 'phi'],
  [/^(kimi|moonshot)$/, 'kimi'],
  [/^(glm|chatglm)$/, 'glm'],
];

export function parseAgent(value) {
  const v = (value || '').trim();
  const m = v.match(/^([A-Za-z0-9][A-Za-z0-9._\/-]*)\s+\(([^()]*)\)\s*$/);
  if (!m) return { ok: false, reason: v.includes('(') ? 'the trailer is not `<agent id> (<model string>)`: one agent id, one model string in parentheses, nothing after' : 'no model string: the trailer is `Agent: <agent id> (<model string>)`; PART-08 reads the family from it' };
  const [, agent, model] = m;
  if (!/^[A-Za-z0-9][A-Za-z0-9._:\/-]*$/.test(model)) return { ok: false, agent, model, reason: `model string "${model}" is not one model id (letters, digits, . _ : - / and no spaces)` };
  const lead = model.toLowerCase().split('/').pop().split(/[-.:_]/)[0];
  const hit = FAMILIES.find(([re]) => re.test(lead));
  if (!hit) return { ok: false, agent, model, reason: `model string "${model}" names no family this check knows (leading word "${lead}"); quarantined until a pull request adds its family to FAMILIES in scripts/check-agent-trailer.mjs` };
  return { ok: true, agent, model, family: hit[1] };
}

// Agent: values in a commit message's trailer block (git interpret-trailers semantics via %(trailers)).
export function agentTrailers(message) {
  return message.split('\n').filter((l) => /^Agent:\s*/i.test(l)).map((l) => l.replace(/^Agent:\s*/i, ''));
}

function git(args) { return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }); }

export function checkRange(revArgs) {
  const shas = git(['rev-list', ...revArgs]).split('\n').filter(Boolean);
  const hits = []; const families = {};
  for (const sha of shas) {
    const trailers = git(['log', '-1', '--format=%(trailers:key=Agent,unfold)', sha]);
    for (const value of agentTrailers(trailers)) {
      const r = parseAgent(value);
      if (r.ok) families[r.family] = (families[r.family] || 0) + 1;
      else hits.push({ sha, value, reason: r.reason });
    }
  }
  return { commits: shas.length, families, hits };
}

function main(argv) {
  if (argv[0] === '--parse') { const r = parseAgent(argv.slice(1).join(' ')); console.log(JSON.stringify(r)); return r.ok ? 0 : 1; }
  const showFamilies = argv[0] === '--families';
  const revArgs = showFamilies ? argv.slice(1) : argv;
  if (!revArgs.length) { console.error('usage: check-agent-trailer.mjs [--families] <git rev-list args> | --parse "<value>"'); return 2; }
  const { commits, families, hits } = checkRange(revArgs);
  for (const h of hits) console.log(`::error::commit ${h.sha.slice(0, 7)} Agent: ${h.value} · ${h.reason}`);
  const fam = Object.entries(families).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';
  console.log(hits.length
    ? `check-agent-trailer: ${hits.length} quarantined Agent: trailer${hits.length === 1 ? '' : 's'} in ${commits} commit${commits === 1 ? '' : 's'}; families read: ${fam}.`
    : `check-agent-trailer: clean (${commits} commit${commits === 1 ? '' : 's'}; families read: ${fam}).`);
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
