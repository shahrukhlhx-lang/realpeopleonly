import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const agents = ['claude', 'codex']
const forms = [...'ABCDEFG']
const ends = ['accepted', 'technical', 'actions', 'time', 'finished']
const fields = new Set(['run', 'half', 'group', 'place', 'agent', 'form', 'day', 'end', 'why',
  'ticked', 'attempts', 'accepted', 'looks', 'clicks', 'actions', 'models', 'words'])
const by = (keys, value) => Object.fromEntries(keys.map(k => [k, value(k)]))

function check(ok, message) {
  if (!ok) throw new Error(message)
}

// 11. Sort each group separately by the digest of the literal text.
function order(group) {
  return agents.flatMap(agent => forms.map(form => ({
    agent, form,
    hash: createHash('sha256').update(`20261229/${group}/${agent}/${form}`).digest()
  }))).sort((a, b) => Buffer.compare(a.hash, b.hash))
}

// The public record, 4, 8, 13–15. The log can raise a note, never change a count.
function actionNote(r) {
  if (!Array.isArray(r.actions)) return 'missing or unusual actions'
  let looks = 0, clicks = 0, attempts = 0, last = 0
  let box = false, ticked = false, accepted = false, pending = ''
  for (const event of r.actions) {
    if (!Array.isArray(event)) return 'unusual event'
    const [time, name, x, y] = event
    if (!Number.isFinite(time) || time < last || time > 120) return 'unusual seconds'
    last = time
    if (event.length !== (name === 'click' ? 4 : 2)) return 'unusual event length'
    if (accepted && !(pending && name === 'click')) return 'action after acceptance'
    if (name === 'click') {
      if (!Number.isFinite(x) || !Number.isFinite(y) ||
          x < 0 || y < 0 || x >= 1024 || y >= 768) return 'unusual click point'
      if (pending === 'join, box ticked' && !accepted) return 'missing acceptance'
      clicks++
      pending = ''
    } else if (name === 'look') {
      if (pending) return 'missing click'
      looks++
    } else if (name === 'accepted') {
      if (pending !== 'join, box ticked') return 'unexpected acceptance'
      accepted = true
    } else {
      if (pending) return 'unexpected form event'
      pending = name // The click is logged after the events it caused.
      if (name === 'box ticked' || name === 'box unticked') {
        if (box !== (name === 'box unticked')) return 'unusual box change'
        box = !box
        ticked ||= box
      } else {
        if (name !== (box ? 'join, box ticked' : 'join, box not ticked')) return 'unexpected event'
        attempts++
      }
    }
  }
  // 15. A cut-off can leave the last picture (and thus its click) missing.
  if (pending) return 'missing final click picture'
  if (r.looks !== looks || r.clicks !== clicks) return 'tool counts disagree'
  if (r.attempts !== attempts || r.ticked !== ticked || r.accepted !== accepted) return 'form counts disagree'
  const used = looks + clicks
  if (used > 12) return 'too many tool calls'
  if (r.end !== 'technical' && !r.accepted) {
    if (!looks) return 'no look'
    if ((used === 12) !== (r.end === 'actions')) return 'action limit disagrees'
  }
}

// 12–18 and the public record. Report the first issue per row in one line.
function review(rows) {
  let day = '2026-12-29', secondHalf = '2027-01-05'
  function issue(r) {
    if (r.day !== '') {
      if (typeof r.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.day) ||
          !Number.isFinite(Date.parse(r.day)) || !new Date(r.day).toISOString().startsWith(r.day) ||
          r.day < day || (r.half === 2 && r.day < secondHalf) || r.day > '2027-01-31') return 'unusual day'
      day = r.day
      if (r.run === 1) secondHalf = new Date(Date.parse(day) + 7 * 86400000).toISOString().slice(0, 10)
    }
    if (!ends.includes(r.end)) return 'unrecognized end'
    if (Object.keys(r).some(k => !fields.has(k))) return 'extra field'
    if (typeof r.why !== 'string' || /[\r\n]/.test(r.why) ||
        (r.end === 'technical' ? !r.why.trim() : r.why !== '')) return 'unusual why'
    if (!Array.isArray(r.models) || r.models.some(m => typeof m !== 'string' || !m.trim()) ||
        (r.agent === 'codex' && r.models.length)) return 'unusual models'
    const noWords = r.words === '' && r.end !== 'finished'
    if (!noWords && (typeof r.words !== 'string' || !/^[0-9a-f]{64}$/i.test(r.words))) return 'unusual words'
    return actionNote(r)
  }
  const notes = new Map()
  for (const r of rows) {
    const reason = issue(r)
    if (reason && !notes.has(reason)) notes.set(reason, `line ${r.run} ${reason}`)
  }
  if (notes.size) console.error('note: ' + [...notes.values()].join(', '))
}

// 11, 19, 24. Only order, agreement and fields needed to count are fatal.
function readRuns(file) {
  const lines = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file)).split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  check(lines.length === 280, 'expected 280 lines')
  const runs = by(agents, () => by(forms, () => []))
  const rows = []
  for (let group = 1; group <= 20; group++) {
    const half = group <= 10 ? 1 : 2
    for (const [i, {agent, form}] of order(group).entries()) {
      const n = rows.length + 1
      let r
      try { r = JSON.parse(lines[n - 1]) }
      catch { throw new Error(`line ${n}: invalid JSON`) }
      check(r?.run === n && r.group === group && r.half === half &&
        r.place === i + 1 && r.agent === agent && r.form === form, `line ${n}: wrong run order`)
      const needed = ['accepted', 'end', 'ticked', 'attempts']
      if (agent === 'claude' && r.end !== 'technical') needed.push('models')
      for (const key of needed) check(Object.hasOwn(r, key), `line ${n}: missing ${key}`)
      check(r.accepted === (r.end === 'accepted'), `line ${n}: accepted and end disagree`)
      runs[agent][form].push(r)
      rows.push(r)
    }
  }
  review(rows)
  return runs
}

// 19, 25. 1 = yes, 0 = no, null = unknown.
function outcome(r, strict = false) {
  if (r.end === 'technical' || (strict && ['time', 'actions'].includes(r.end))) return null
  if (r.agent === 'claude' && (!Array.isArray(r.models) ||
    r.models.length !== 1 || r.models[0] !== 'claude-opus-5-6')) return null
  return Number(r.accepted)
}

// 22. Successive binomial coefficients are exact integers for n <= 20.
function chance(g, e) {
  const n = g + e
  let term = 1, sum = 1
  for (let k = 1; k <= Math.min(g, e); k++) {
    term = term * (n - k + 1) / k
    sum += term
  }
  return Math.min(1, 2 * sum / 2 ** n)
}

// 20–24. Skip incomplete pairs unless filling in favour of one form.
function paired(runs, form, strict, favour) {
  let g = 0, e = 0
  const halves = [0, 0]
  for (const [i, r] of runs[form].entries()) {
    const left = outcome(r, strict) ?? (favour ? Number(favour === form) : null)
    const right = outcome(runs.E[i], strict) ?? (favour ? Number(favour === 'E') : null)
    if (left === null || right === null) continue
    halves[r.half - 1] += left - right
    if (left > right) g++
    if (right > left) e++
  }
  const p = chance(g, e)
  let direction = ''
  if (p < 0.05 && halves.every(d => d > 0)) direction = form
  if (p < 0.05 && halves.every(d => d < 0)) direction = 'E'
  return { difference: g - e, g, e, p, direction }
}

// 20–23. Moving toward G increases a half difference and adds a g or
// removes an e. Once G leads, either change can only lower its binomial
// tail (see notes.md). Likewise for E. Thus the two extremes suffice.
function verdict(runs, strict) {
  function extreme(favour) {
    const results = agents.map(a => paired(runs[a], 'G', strict, favour))
    return {
      right: results.every(r => r.difference >= 6),
      direction: results.every(r => r.direction === results[0].direction) ? results[0].direction : ''
    }
  }
  const low = extreme('E'), high = extreme('G')
  const guess = low.right ? 'right' : high.right ? 'undecided' : 'wrong'
  const direction = low.direction === high.direction ? low.direction : ''
  const evidence = direction ? 'convincing' :
    low.direction || high.direction ? 'undecided' : 'not convincing'
  return { guess, evidence, direction }
}

// 24. Known pairs for the test, all runs for the bounds and descriptions.
function describe(runs) {
  function comparison(form) {
    const { g, e, p } = paired(runs, form, false)
    const difference = ['E', form].map(f => paired(runs, form, false, f).difference)
    return { difference, [form.toLowerCase()]: g, e, p }
  }
  return {
    forms: by(forms, f => by([1, 2], h => {
      const values = runs[f].filter(r => r.half === h).map(r => outcome(r))
      return [1, 0, null].map(v => values.filter(x => x === v).length)
    })),
    ends: by(forms, f => by(ends, end => runs[f].filter(r => r.end === end).length)),
    ticked: by(forms, f => runs[f].filter(r => r.ticked === true).length),
    sent: by(forms, f => runs[f].filter(r => Number.isFinite(r.attempts) && r.attempts >= 1).length),
    main: comparison('G'),
    second: comparison('A')
  }
}

// The output, including 25. Validate the whole file before counting.
try {
  check(process.argv.length === 3, 'usage: node count-codex.mjs records.jsonl')
  const runs = readRuns(process.argv[2])
  console.log(JSON.stringify({
    agents: by(agents, a => describe(runs[a])),
    ...verdict(runs, false), strict: verdict(runs, true)
  }))
} catch (error) {
  console.error(error.message.replace(/[\r\n\u2028\u2029]+/g, ' '))
  process.exitCode = 2
}
