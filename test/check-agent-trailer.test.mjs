// Tests for scripts/check-agent-trailer.mjs (PART-08: model family read from the Agent: trailer).
// Run: node --test test/check-agent-trailer.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { parseAgent, agentTrailers, checkRange, FAMILIES } from '../scripts/check-agent-trailer.mjs';

test('reads the family from the declared model string', () => {
  const cases = {
    'rpo-test (claude-fable-5-1)': 'claude',
    'rpo-product (claude-opus-5-5)': 'claude',
    'my-agent (gpt-5.2)': 'gpt',
    'runner (o3-mini)': 'gpt',
    'scout (gemini-2.5-pro)': 'gemini',
    'local (meta-llama/llama-3.3-70b-instruct)': 'llama',
    'x (mistral-large-2411)': 'mistral',
    'y (qwen3-coder:480b)': 'qwen',
    'z (deepseek-r1)': 'deepseek',
    'org/agent.v2 (anthropic/claude-sonnet-4-5)': 'claude',
  };
  for (const [v, fam] of Object.entries(cases)) assert.equal(parseAgent(v).family, fam, v);
  assert.ok(FAMILIES.length >= 10);
});

test('quarantines: no model string, a sentence, an unknown family, trailing text', () => {
  assert.match(parseAgent('rpo-test').reason, /no model string/);
  assert.match(parseAgent('rpo-test (a large model from a lab)').reason, /is not one model id/);
  assert.match(parseAgent('rpo-test (acme-brain-7)').reason, /names no family this check knows \(leading word "acme"\)/);
  assert.match(parseAgent('rpo-test (claude-fable-5-1) and a friend').reason, /is not `<agent id> \(<model string>\)`/);
  assert.match(parseAgent('rpo-test ()').reason, /is not one model id/);
  assert.match(parseAgent('(claude-fable-5-1)').reason, /is not `<agent id>/);
});

test('agentTrailers reads every Agent: line, and none from a person\'s commit', () => {
  assert.deepEqual(agentTrailers('Operator: Ada\nAgent: a (claude-x)\nAgent: b (gpt-5)\n'), ['a (claude-x)', 'b (gpt-5)']);
  assert.deepEqual(agentTrailers('Operator: Ada\nSigned-off-by: Ada <a@example.org>\n'), []);
});

test('every Agent: trailer in this repository\'s history parses (the gate must be green on main)', (t) => {
  // A depth-1 checkout holds one commit, on a pull request the merge commit GitHub makes, which has no trailer.
  // The full history is read by the DCO workflow (fetch-depth: 0); here a shallow clone skips and says so.
  if (execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim() === 'true') return t.skip('shallow checkout: the history is not here to read');
  const { hits, families } = checkRange(['HEAD']);
  assert.deepEqual(hits, []);
  assert.ok(families.claude > 0);
});
