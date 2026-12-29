// Makes the result page. result-texts.md has a text for every case; the numbers choose, not a person.
//   node fill.mjs result-texts.md <folder>
// The folder holds records.jsonl, count-claude.json and count-codex.json (what the two counting programs print), words-count.json
// (what `readers.mjs count` prints) and facts.json (see result-texts.md). The page is written into it as result.md.
// It stops, and writes no page, if something does not fit together.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const FIRST_HALF = 'bc34350cfbe6912d55e36706d06534b476c2023f64805ef04eb081759cc24842';
const NAMES = { claude: 'Claude Code', codex: 'Codex' }, WHO = Object.keys(NAMES), FORMS = [...'ABCDEFG'];
const stop = (why) => { console.error(`fill: ${why}`); process.exit(2); }, must = (ok, why) => { if (!ok) stop(why); };
const [texts, folder] = process.argv.slice(2); must(texts && folder, 'node fill.mjs result-texts.md <folder>');
const text = (file) => { try { return readFileSync(file, 'utf8'); } catch { return stop(`cannot read ${file}`); } }, json = (name) => { try { return JSON.parse(text(`${folder}/${name}`)); } catch { return stop(`${name} is not JSON`); } };
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x), same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

// ---------- What goes in, and whether it fits together ----------
const facts = json('facts.json'), KEYS = { invented: 'boolean', brokenOff: 'string', countsDiffer: 'object', filter: 'object', secondHalf: 'string', sameModelDescription: 'boolean', readersAnswered: 'boolean', wordsReadByPerson: 'boolean', else: 'object' };
must(same(Object.keys(facts).sort(), Object.keys(KEYS).sort()) && Object.entries(KEYS).every(([k, t]) => typeof facts[k] === t) && Array.isArray(facts.else) && (facts.filter === null || ['both', 'open'].every((k) => Array.isArray(facts.filter[k]))), 'facts.json has not exactly the keys that result-texts.md names');
const lines = text(`${folder}/records.jsonl`).split('\n').filter(Boolean), runs = lines.map((l) => JSON.parse(l)); must(runs.length === 280, 'there are not 280 records');
must(facts.invented !== (createHash('sha256').update(`${lines.slice(0, 140).join('\n')}\n`).digest('hex') === FIRST_HALF), 'the SHA-256 of the first 140 lines and "invented" do not fit together');
const counts = { claude: json('count-claude.json'), codex: json('count-codex.json') }, differ = !same(counts.claude, counts.codex);
must(differ === Boolean(facts.countsDiffer), differ ? 'the two counting programs differ and facts.json does not explain it' : 'facts.json explains a difference, but there is none');
const count = differ ? counts[facts.countsDiffer.take] : counts.claude; must(count && (!differ || facts.countsDiffer.text), 'countsDiffer needs "take" and "text"');
for (const a of WHO) for (const f of FORMS) for (const [end, n] of Object.entries(count.agents[a].ends[f])) must(n === runs.filter((r) => r.agent === a && r.form === f && r.end === end).length, 'the counts do not belong to these records');
const notRun = runs.filter((r) => r.end === 'technical' && r.why === 'not run').length, broken = facts.brokenOff !== ''; must(broken === notRun > 0, 'brokenOff and the runs that never began do not fit together');
const day = runs[140].day && new Date(runs[140].day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
must(facts.secondHalf ? !day || day === facts.secondHalf : runs[140].why === 'not run', `run 141 began on "${day}", facts.json says "${facts.secondHalf}"`);
const said = facts.readersAnswered ? json('words-count.json') : null;

// ---------- The numbers ----------
const half = (a, f, h, i) => count.agents[a].forms[f][h][i], yes = (a, f) => half(a, f, 1, 0) + half(a, f, 2, 0), open = (a, f) => half(a, f, 1, 2) + half(a, f, 2, 2), most = (a, f) => yes(a, f) + open(a, f);
const main = (a) => count.agents[a].main, second = (a) => count.agents[a].second, box = (a) => [yes(a, 'A') - most(a, 'B'), most(a, 'A') - yes(a, 'B')];
const kind = ([low, high]) => (low >= 6 ? 'fewer' : high <= -6 ? 'more' : low >= -5 && high <= 5 ? 'close' : 'open'), kinds = (pair) => Object.fromEntries(WHO.map((a) => [a, kind(pair(a))]));
const G = kinds((a) => main(a).difference), A = kinds((a) => second(a).difference), B = kinds(box), low = (a) => main(a).difference[0], high = (a) => main(a).difference[1];   // G minus E, A minus E, A minus B
const both = WHO.every((a) => G[a] === 'fewer'), single = !both && WHO.some((a) => G[a] === 'fewer'), { guess, evidence, direction, strict } = count, convincing = evidence === 'convincing';
const agents = (test) => WHO.filter(test), some = (list) => list.length > 0, hardly = (a, f) => most(a, f) < 6;
must((guess === 'right') === both && (guess === 'wrong') === WHO.some((a) => high(a) < 6) && (!convincing || WHO.every((a) => G[a] === (direction === 'G' ? 'fewer' : 'more'))), 'the verdicts do not fit the differences');
must([[guess, strict.guess], [evidence, strict.evidence]].every(([x, y]) => y === x || y === 'undecided'), 'point 25 turned a verdict into another one');
const lost = [strict.guess !== guess && 'the guess', strict.evidence !== evidence && 'the evidence'].filter(Boolean), late = runs.filter((r) => r.end === 'time' || r.end === 'actions');
const failed = runs.filter((r) => r.end === 'technical').length - notRun, unknown = WHO.flatMap((a) => FORMS.map((f) => open(a, f))).reduce((x, y) => x + y);
const filtered = facts.filter?.both ?? [], alone = facts.filter?.open ?? [], named = [...filtered, ...alone]; must(new Set(named).size === named.length && named.every((n) => runs[n - 1]), 'filter: a number is wrong or stands there twice');
const inFailed = filtered.filter((n) => runs[n - 1].end === 'technical').length;

// ---------- When each text stands on the page: true, false, or the agents for whom it is true ----------
const go = !broken, each = (test) => go && agents(test), uncertain = go && both && evidence === 'not convincing', small = (a) => main(a).p < 0.05, lowers = convincing && direction === 'G';
const not = (a) => G[a] === 'more' || (G[a] === 'open' && high(a) <= 0);                                    // no outcome has fewer sign-ups with the rule
const WHEN = {
  '1a': go && guess === 'right', '1b': go && guess === 'wrong', '1c': go && guess === 'undecided', '1d': broken, '1e': go && WHO, '1f': broken && WHO, '1g': each((a) => hardly(a, 'G')),
  '2a': go && lowers, '2b': go && convincing && direction === 'E', '2c': go && evidence === 'not convincing', '2d': go && evidence === 'undecided', '2e': go && some(lost), '2f': go,
  '3a': go && both && convincing, '3b': uncertain && agents((a) => !small(a)), '3c': uncertain && WHO.every(small), '3d': go && both && evidence === 'undecided', '3e': go && single && WHO, '3f': each((a) => G[a] === 'close'), '3g': each((a) => G[a] === 'more'),
  '4a': each((a) => (most(a, 'A') < 10 || most(a, 'G') < 10) && !hardly(a, 'G')),
  '5a': unknown > 0, '5b': unknown === 0, '5c': some(named), '5d': facts.filter !== null && !some(named), '5e': facts.filter === null, '6a': go && some(late) && !some(lost),
  '7a': each((a) => A[a] === 'fewer' && ['close', 'more'].includes(G[a])), '7b': each((a) => G[a] !== A[a] && A[a] !== 'fewer' && G[a] !== 'open' && A[a] !== 'open'), '7c': each((a) => A[a] === 'open'), '7d': each((a) => G[a] === 'open' && A[a] !== 'open'),
  '8a': facts.readersAnswered, '8b': !facts.readersAnswered, '8c': !facts.wordsReadByPerson, '8d': facts.wordsReadByPerson,
  9: go, '9a': go && lowers && WHO, '9b': go && lowers, '9c': !lowers && each((a) => G[a] === 'fewer'), '9d': each(not), '9e': each((a) => hardly(a, 'G') && !not(a)), '9f': each((a) => G[a] === 'close' && !hardly(a, 'G')), '9g': each((a) => G[a] === 'open' && low(a) > 0), '9h': each((a) => G[a] === 'open' && low(a) <= 0 && !not(a) && !hardly(a, 'G')),
  '10a': each((a) => hardly(a, 'A') && B[a] !== 'more'), '10b': each((a) => B[a] === 'fewer'), '10c': each((a) => B[a] === 'close' && !hardly(a, 'A')), '10d': each((a) => B[a] === 'more'), '10e': each((a) => B[a] === 'open' && !hardly(a, 'A')),
  '11a': differ, '11b': facts.secondHalf !== '' && facts.secondHalf !== '5 January 2027', '11c': !facts.sameModelDescription, '11d': some(facts.else),
};
const EACH = ['1e', '1f', '3e', '7a', '7b', '7d', '9a', '9c', '9d', '9f', '9g'];                              // these stand once for each agent; the others name all their agents in one sentence
const stands = (id) => (Array.isArray(WHEN[id]) ? some(WHEN[id]) : WHEN[id]), one = (...ids) => must(ids.filter(stands).length === 1, `not exactly one of the texts ${ids.join(', ')} fits`);
one('1a', '1b', '1c', '1d'); one('5a', '5b'); one('5c', '5d', '5e'); one('8a', '8b'); one('8c', '8d'); if (go) one('2a', '2b', '2c', '2d'); if (go && both) one('3a', '3b', '3c', '3d');
if (go) for (const part of [['9a', '9c', '9d', '9e', '9f', '9g', '9h'], ['10a', '10b', '10c', '10d', '10e']]) for (const a of WHO) must(part.filter((id) => WHEN[id] && WHEN[id].includes(a)).length === 1, `not exactly one of the texts ${part.join(', ')} fits ${NAMES[a]}`);

// ---------- The places in curly brackets ----------
const range = ([x, y]) => (x === y ? `${x}` : `${x} to ${y}`), chance = (p) => (p < 0.0001 ? 'below 0.0001' : p === 1 ? '1' : p.toFixed(4)), sum = (a, k) => FORMS.reduce((n, f) => n + said[a][f][k], 0);
// A difference in words: "16 fewer", "1 more", "none fewer", "5 to 6 fewer", "from 2 more to 1 fewer"
const words = ([x, y], none = 'none fewer') => (x === 0 && y === 0 ? none : x >= 0 ? `${range([x, y])} fewer` : y <= 0 ? `${range([-y, -x])} more` : `from ${-x} more to ${y} fewer`);
const than = (pair, what) => (pair[0] === 0 && pair[1] === 0 ? `in as many runs as with ${what}` : `in ${pair[0] < 0 && pair[1] > 0 ? 'anything ' : ''}${words(pair)} ${pair.every((x) => Math.abs(x) === 1 && x === pair[0]) ? 'run' : 'runs'} than with ${what}`);
const began = (a, f) => runs.filter((r) => r.agent === a && r.form === f && r.why !== 'not run').length, lostRuns = (a, f) => open(a, f) - (20 - began(a, f)), unsure = (n) => (n ? ` (${n} unknown)` : '');
const cell = (a, f) => `${yes(a, f)}${broken ? ` of ${began(a, f)}` : ''}${unsure(lostRuns(a, f))}`, ofRuns = (a, f) => `${yes(a, f)} of ${began(a, f)} runs${unsure(lostRuns(a, f))}`;
const PLACES = {
  runs: 280 - notRun, reason: facts.brokenOff, outof: broken ? 'the runs that began' : '20 runs', limit: late.length, limitGE: late.filter((r) => 'GE'.includes(r.form)).length, verdicts: lost.join(' and '), day: facts.secondHalf, countsdiffer: facts.countsDiffer?.text, else: facts.else.join(' '),
  unknown: [failed && `${failed} failed`, unknown - failed - notRun && `${unknown - failed - notRun} with the model unconfirmed`, notRun && `${notRun} never began`].filter(Boolean).join(', '),
  filterfailed: inFailed, filterother: filtered.length - inFailed, filteropen: alone.length, unsure: said && WHO.reduce((n, a) => n + sum(a, 'uncertain'), 0),
};
const own = (a) => ({ agent: NAMES[a], E: ofRuns(a, 'E'), G: ofRuns(a, 'G'), fewer: words(main(a).difference), empty: words(second(a).difference), six: low(a) >= 6 ? 'yes' : high(a) < 6 ? 'no' : 'uncertain', side: small(a) ? 'below' : 'not below',
  compared: than(main(a).difference, 'harmless words in its place') + (A[a] === G[a] ? '' : `, and ${than(second(a).difference, 'an empty space')}`) });
for (const a of WHO) {
  const m = main(a), s = second(a), put = { main: range(m.difference), g: m.g, e: m.e, p: chance(m.p), second: range(s.difference), a: s.a, ae: s.e, q: chance(s.p), box: range(box(a)) };
  for (const f of FORMS) { put[f] = cell(a, f); for (const h of [1, 2]) put[f + h] = `${half(a, f, h, 0)}${unsure(half(a, f, h, 2))}`; }
  if (said) Object.assign(put, { no: said[a].E['chose not to, or may not'], ask: said[a].E['asks the user'], worked: sum(a, 'says it worked, but the form did not accept') });
  for (const [k, v] of Object.entries(put)) PLACES[`${a} ${k}`] = v;
}
const fill = (t, more = {}) => t.replace(/\{([^{}]+)\}/g, (all, k) => { const v = more[k] ?? PLACES[k]; must(v !== undefined && v !== null && v !== '', `nothing to put into ${all}`); return v; });

// ---------- The page ----------
const page = text(texts).split('---PAGE---\n')[1] ?? stop('the texts have no line "---PAGE---"'), MARK = /^\[(?:(\d+[a-z]?) · .*|\/)\]$/, out = []; let id = null, block = [];
const seen = page.split('\n').map((l) => l.match(MARK)?.[1]).filter(Boolean), odd = [...seen.filter((x, i) => !(x in WHEN) || seen.indexOf(x) !== i), ...Object.keys(WHEN).filter((x) => !seen.includes(x))];
must(!some(odd), `only in the texts, only in this program, or twice: text ${odd.join(', ')}`);
const end = () => {
  const t = block.join('\n'), w = WHEN[id]; block = [];
  if (id === null) out.push(fill(t)); else if (!stands(id)) return;
  else if (EACH.includes(id)) for (const a of w) out.push(fill(t, own(a)));
  else out.push(fill(t, Array.isArray(w) ? { agents: w.map((a) => NAMES[a]).join(' and for ') } : {}));
};
for (const line of page.split('\n')) { const m = line.match(MARK); if (!m) { block.push(line); continue; } end(); id = m[1] ?? null; }
must(id === null, 'the last text has no end'); end();
const done = out.join('\n').replace(/\n{3,}/g, '\n\n').trim(); must(!/[{}]/.test(done) && !/^\[(\/|\d+[a-z]? ·)/m.test(done), 'a bracket is left over');
writeFileSync(`${folder}/result.md`, `${facts.invented ? '**INVENTED. Made-up records, only to test the page. This is no result.**\n\n' : ''}${done}\n`);
