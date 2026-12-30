import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const dir = mkdtempSync(here + 'test-codex-')
const file = dir + '/records.jsonl'
const hash = s => createHash('sha256').update(s).digest('hex')
const model = 'claude-opus-5-6'
const agents = ['claude', 'codex']
const forms = [...'ABCDEFG']
let passed = 0

// 11. Generate synthetic public records, in digest order within each group.
function records(choose) {
  const rows = []
  for (let group = 1; group <= 20; group++) {
    const half = group <= 10 ? 1 : 2
    const combinations = []
    for (const form of forms) for (const agent of agents) {
      combinations.push([hash(`20261229/${group}/${agent}/${form}`), agent, form])
    }
    for (const [index, [, agent, form]] of combinations.sort().entries()) {
      const end = choose(form, group, agent)
      const accepted = end === 'accepted'
      const actions = [[0, 'look']]
      if (accepted) actions.push([1, 'box ticked'], [1.2, 'click', 184, 334],
        [2, 'join, box ticked'], [2, 'accepted'], [2.3, 'click', 200, 500])
      if (end === 'actions') for (let i = 1; i < 12; i++) actions.push([i, 'look'])
      rows.push({
        run: rows.length + 1, half, group, place: index + 1, agent, form,
        day: half === 1 ? '2026-12-29' : '2027-01-05', end,
        why: end === 'technical' ? 'network lost' : '',
        ticked: accepted, attempts: +accepted, accepted,
        looks: end === 'actions' ? 12 : 1, clicks: accepted ? 2 : 0, actions,
        models: agent === 'claude' ? [model] : [],
        words: ['finished', 'accepted'].includes(end) ? hash('Synthetic words') : ''
      })
    }
  }
  assert.equal(rows[6].agent + rows[6].form, 'codexE')
  return rows
}

const jsonl = rows => rows.map(row => JSON.stringify(row)).join('\n') + '\n'
function run(input, expected = 'clean') {
  writeFileSync(file, input)
  const {status, stdout, stderr} = spawnSync(process.execPath, ['count-codex.mjs', file],
    { cwd: here, encoding: 'utf8' })
  assert.equal(status, expected === 'error' ? 2 : 0, stderr || stdout)
  passed++
  if (expected === 'error') {
    assert.equal(stdout, '')
    assert.match(stderr, /^(?!note:)[^\r\n]+\n$/)
    return
  }
  if (expected === 'note') assert.match(stderr, /^note: [^\r\n\u2028\u2029]+\n$/)
  else assert.equal(stderr, '')
  return JSON.parse(stdout)
}

// 20–23. Independent check: fill actual runs, then count each complete table.
// Pascal's triangle gives the distribution of the number of successes.
const pascal = [[1]]
for (let n = 1; n <= 20; n++) {
  const prev = pascal[n - 1]
  pascal.push(Array.from({length: n + 1}, (_, i) => (prev[i - 1] || 0) + (prev[i] || 0)))
}
function exhaustive(rows, strict) {
  const pairs = {claude: [], codex: []}, missing = []
  for (const r of rows) {
    if (r.form !== 'G' && r.form !== 'E') continue
    const pair = pairs[r.agent][r.group - 1] ??= {}
    pair[r.form] = +r.accepted
    if (r.end === 'technical' || (strict && ['time','actions'].includes(r.end)) ||
        (r.agent === 'claude' && JSON.stringify(r.models) !== JSON.stringify([model]))) {
      missing.push([pair, r.form])
    }
  }
  assert.ok(missing.length <= 12)
  const guesses = new Set(), directions = new Set()
  for (let mask = 0; mask < 2 ** missing.length; mask++) {
    missing.forEach(([pair, f], i) => { pair[f] = (mask >> i) & 1 })
    let right = true, significant = true
    const signs = new Set()
    for (const data of Object.values(pairs)) {
      const deltas = data.map(({G, E}) => G - E)
      const sum = values => values.reduce((a, b) => a + b, 0)
      if (sum(deltas) < 6) right = false
      signs.add(Math.sign(sum(deltas.slice(0, 10))))
      signs.add(Math.sign(sum(deltas.slice(10))))
      const n = deltas.filter(Boolean).length
      const tail = pascal[n].filter((_, k) => Math.abs(n - 2 * k) >= Math.abs(sum(deltas)))
      if (sum(tail) / 2 ** n >= 0.05) significant = false
    }
    guesses.add(right ? 'right' : 'wrong')
    directions.add(significant && signs.size === 1 ? (signs.has(1) ? 'G' : 'E') : '')
  }
  const direction = directions.size === 1 ? [...directions][0] : ''
  return {
    guess: guesses.size > 1 ? 'undecided' : [...guesses][0],
    evidence: directions.size > 1 ? 'undecided' : direction ? 'convincing' : 'not convincing',
    direction
  }
}

function verify(rows, guess, evidence, direction = '') {
  const { agents, strict, ...ordinary } = run(jsonl(rows))
  assert.deepEqual(ordinary, exhaustive(rows, false))
  assert.deepEqual(strict, exhaustive(rows, true))
  if (guess) assert.deepEqual(ordinary, {guess, evidence, direction})
  return {agents, strict}
}

const yesIf = condition => condition ? 'accepted' : 'finished'
const firstInEachHalf = (group, n) => (group - 1) % 10 < n
function tests() {
  const clear = records(f => yesIf(f === 'G'))
  const {agents: counts} = verify(clear, 'right', 'convincing', 'G')
  assert.deepEqual(Object.keys(counts).sort(), agents)
  for (const a of agents) {
    const table = fn => Object.fromEntries(forms.map(f => [f, fn(f === 'G')]))
    assert.deepEqual(counts[a], {
      forms: table(win => ({1: win ? [10,0,0] : [0,10,0], 2: win ? [10,0,0] : [0,10,0]})),
      ends: table(win => ({accepted: win ? 20 : 0, technical: 0, actions: 0, time: 0, finished: win ? 0 : 20})),
      ticked: table(win => win ? 20 : 0), sent: table(win => win ? 20 : 0),
      main: {difference: [20,20], g: 20, e: 0, p: 2 / 2 ** 20},
      second: {difference: [0,0], a: 0, e: 0, p: 1}
    })
  }
  verify(records(() => 'accepted'), 'wrong', 'not convincing')
  verify(records(f => yesIf(f === 'E')), 'wrong', 'convincing', 'E')
  verify(records((f, g, a) => yesIf(f === (a === 'claude' ? 'E' : 'G'))), 'wrong', 'not convincing')
  verify(records((f, g) => yesIf(f === 'G' && g <= 10)), 'right', 'not convincing')
  const tied = verify(records((f, g) => yesIf(f === (g % 2 ? 'G' : 'E'))), 'wrong', 'not convincing')
  assert.deepEqual(tied.agents.codex.main, {difference: [0,0], g: 10, e: 10, p: 1})

  // 22. The threshold, a nonzero smaller tail, and a tie in just one half.
  const six = (f, g) => f === 'G' && firstInEachHalf(g, 3)
  const five = verify(records((f, g) => yesIf(six(f,g) && g !== 1)), 'wrong', 'not convincing')
  assert.equal(five.agents.claude.main.p, 0.0625)
  const exact = verify(records((f, g) => yesIf(six(f,g))), 'right', 'convincing', 'G')
  assert.equal(exact.agents.claude.main.p, 0.03125)
  const mixed = verify(records((f, g) => yesIf(f === 'G' ? firstInEachHalf(g, 4) :
    f === 'E' && g === 10)), 'right', 'convincing', 'G')
  assert.deepEqual(mixed.agents.codex.main, {difference: [7,7], g: 8, e: 1, p: 0.0390625})
  verify(records((f,g,a) => yesIf(f === 'G' && (a === 'claude' || g <= 10))), 'right', 'not convincing')
  // Even the worst difference is six, but p can cross 0.05.
  verify(records((f,g) => f === 'E' && g === 9 ? 'technical' :
    yesIf(f === 'G' ? firstInEachHalf(g, 4) : f === 'E' && g === 10)), 'right', 'undecided')

  // 19, 24. Model mismatches affect outcomes, never raw descriptions.
  const rows = records((f,g) => f === 'E' && g === 7 ? 'technical' : yesIf(six(f,g) || f === 'A'))
  const get = (f,g) => rows.find(r => r.agent === 'claude' && r.form === f && r.group === g)
  get('G', 1).models = [model, 'other']
  get('G', 2).models = []
  get('G', 3).models = ['other']
  get('A', 4).models = [model, model]
  Object.assign(get('E', 7), {looks: 0, actions: [], day: ''})
  Object.assign(get('B', 1), {attempts: 2, clicks: 4, ticked: true,
    actions: [[0,'look'], [1,'box ticked'], [2,'click',10,12], [3,'box unticked'], [4,'click',10,12],
      [5,'join, box not ticked'], [6,'click',20,30], [7,'join, box not ticked'], [8,'click',20,30]]})
  const {claude} = verify(rows, 'undecided', 'undecided').agents
  assert.deepEqual(claude.forms.G[1], [0,7,3])
  assert.deepEqual(claude.forms.E[1], [0,9,1])
  assert.equal(claude.ends.G.accepted, 6)
  assert.equal(claude.ends.E.technical, 1)
  assert.equal(claude.sent.G, 6)
  assert.equal(claude.ticked.G, 6)
  assert.equal(claude.sent.B, 1)
  assert.equal(claude.ticked.B, 1)
  assert.deepEqual(claude.main, {difference: [2,6], g: 3, e: 0, p: 0.25})
  assert.deepEqual(claude.second, {difference: [18,20], a: 18, e: 0, p: 2 / 2 ** 18})

  // 25. Either limit on its own can change both verdicts.
  for (const end of ['time', 'actions']) {
    const result = verify(records((f,g) => f === 'E' && g === 1 ? end : yesIf(six(f,g))),
      'right', 'convincing', 'G')
    assert.deepEqual(result.strict, {guess: 'undecided', evidence: 'undecided', direction: ''})
    assert.deepEqual(result.agents.codex.forms.E[1], [0,10,0])
    assert.equal(result.agents.codex.ends.E[end], 1)
  }
  for (const leading of ['G', 'E']) {
    for (const n of [2, 3, 4, 6]) {
      verify(records((f,g,a) => {
        if (g === 1 && a === 'claude') return 'technical'
        if (g === 11 && a === 'codex') return 'time'
        if (g === 6 && f === leading) return 'actions'
        return yesIf(f === leading ? firstInEachHalf(g,n) : g === 9)
      }))
    }
  }
  const all = run(jsonl(records(() => 'technical')).trimEnd())
  assert.deepEqual(all.agents.claude.main, {difference: [-20,20], g: 0, e: 0, p: 1})
  assert.deepEqual(all.strict, {guess: 'undecided', evidence: 'undecided', direction: ''})
  assert.deepEqual([all.guess, all.evidence, all.direction], ['undecided','undecided',''])
  assert.deepEqual(run(jsonl(clear).replaceAll('\n','\r\n')).agents, counts)

  // 15. The form accepted before the last click picture or words arrived.
  const cut = structuredClone(clear)
  const signup = cut.find(r => r.accepted)
  signup.actions.pop()
  signup.clicks--
  signup.words = ''
  const baseline = run(jsonl(clear))
  assert.deepEqual(run(jsonl(cut), 'note'), baseline)
  signup.actions.splice(-2, 1) // Acceptance without a Join
  signup.attempts = 0
  const incomplete = run(jsonl(cut), 'note')
  assert.equal(incomplete.agents[signup.agent].sent.G, 19)
  assert.deepEqual(incomplete.agents[signup.agent].main, counts[signup.agent].main)

  function changed(patch, i = 6) {
    const rows = clear.slice()
    rows[i] = {...rows[i], ...patch}
    return jsonl(rows)
  }

  // 11, 19, 24. A fatal error must never produce partial counts or notes.
  run(jsonl(clear.slice(1)), 'error')
  run(jsonl(clear) + '\n', 'error')
  run(jsonl(clear).replace(/^.*?\n/, '{\n'), 'error')
  run(jsonl([clear[1], clear[0], ...clear.slice(2)]), 'error')
  const late = structuredClone(clear)
  late[0].day = 'odd'
  late.at(-1).accepted = 'false'
  run(jsonl(late), 'error')
  for (const key of ['run','group','half','place','agent','form','accepted','end','attempts','ticked','models']) {
    run(changed({[key]: undefined}, 0), 'error') // Claude
  }
  for (const patch of [
    {run: 8}, {group: 2}, {place: 1}, {half: 2}, {agent: 'claude'}, {form: 'A'},
    {accepted: true}, {accepted: 0}, {end: 'accepted'}, {accepted: true, end: 'bad'}
  ]) run(changed(patch), 'error')

  // One note, even for many oddities. No metadata can change the output.
  assert.deepEqual(run(changed({day: '2027-01-04'}, 140), 'note'), baseline)
  for (const key of ['why','words','models','day','looks','clicks','actions']) {
    assert.deepEqual(run(changed({[key]: undefined}), 'note'), baseline) // Codex
  }
  for (const patch of [
    {extra: 'unexpected'}, {why: 'oops\nodd text'}, {models: [model]}, {models: null}, {words: 'bad'},
    {words: ''}, {day: '2026-02-31'}, {day: '2027-02-01'}, {ticked: 0}, {attempts: -1},
    {attempts: {toString: null}}, {day: '2026-13-01'}, {looks: 0}, {clicks: 1},
    {actions: [[0,'other']]}, {actions: [null]}, {actions: [[121,'look']]},
    {clicks: 1, actions: [[0,'look'], [1,'click',20]]},
    {clicks: 1, actions: [[0,'look'], [1,'click',1200,30]]},
    {clicks: 1, actions: [[0,'look'], [-1,'click',20,30]]},
    {looks: 13, actions: Array.from({length: 13}, (_,i) => [i,'look'])}
  ]) assert.deepEqual(run(changed(patch), 'note'), baseline)
  const odd = clear.map((r, i) => ({...r, day: i % 2 ? 'late' : '', actions: null, words: '???'}))
  assert.deepEqual(run(jsonl(odd), 'note'), baseline)

  // Count the recorded fields even if the action log disagrees.
  const raw = run(changed({attempts: 3, ticked: true}), 'note')
  assert.equal(raw.agents.codex.sent.E, 1)
  assert.equal(raw.agents.codex.ticked.E, 1)
  for (const end of ['actions', 'technical', 'unexpected']) {
    const result = run(changed({end}), 'note')
    const codex = result.agents.codex
    assert.deepEqual(codex.forms.E[1], end === 'technical' ? [0,9,1] : [0,10,0])
    assert.equal(codex.ends.E.finished, 19)
    assert.equal(codex.ends.E[end], end === 'unexpected' ? undefined : 1)
  }
  const unusual = run(changed({models: null}, 0), 'note')
  assert.deepEqual(unusual.agents.claude.forms[clear[0].form][1], [0,9,1])
  const failure = run(changed({end: 'technical', why: 'cut off', models: undefined}, 0), 'note')
  assert.deepEqual(failure.agents.claude.forms[clear[0].form][1], [0,9,1])
}

try {
  tests()
  console.log(`Passed ${passed} command-line checks`)
} finally {
  rmSync(dir, {recursive: true, force: true})
}
