# Questions and decisions

**What stops the count?** Following the correction, the only record errors that stop the program are a line count other than 280, invalid JSON, the wrong order, disagreement between `accepted` and `end`, or a missing field needed to count. A fatal error gives one line on stderr, exit code 2 and no count. I accept LF or CRLF and an optional final newline. A blank line counts as a line.

**Which fields are needed (11, 19, 24)?** I check `run`, `half`, `group`, `place`, `agent` and `form` against the order calculated from point 11. Every run needs `end`, `accepted`, `ticked` and `attempts`. Only nontechnical Claude runs need `models`. Technical runs are already unknown and Codex outcomes never depend on model names. A missing model field in those cases gets a note.

**What if a needed field has an unexpected value?** I apply the page's tests literally.

- `accepted` must be the Boolean result of comparing `end` with the string `accepted`. An unrecognized end with false gets a note. It contributes to none of the five named end totals, and counts as no unless point 19 makes it unknown.
- A present Claude model value other than the exact one-element array in point 19 makes the outcome unknown. A well-formed list naming another model is an anticipated case.
- I count a tick only for Boolean true and a send for a finite number of attempts at least one. I use these fields even when the action log disagrees. I never reconstruct them from events.

**How are other oddities handled?** After the whole file passes the stop checks, the program reviews it for unusual details. It takes the first issue per row and reports the first line for each distinct issue in a single `note:` line on stderr. It prints the full JSON count and exits 0. Notes contain no record text. Clean records produce no stderr.

**What prompts a note (4, 8, 12–18 and the public record)?** The checks cover extra fields, missing metadata, unexpected model or text formats, dates, seconds, tool counts, click points and inconsistencies between events and recorded totals. They include a missing final click picture, even if a cut-off explains it. A recorded acceptance still stands.

I use ordered UTC days from 29 December through 31 January inclusive. I expect half two from 5 January and at least seven calendar days after a known first run. Empty dates are allowed. I flag times outside 0–120 seconds or going backwards. I expect the box to start empty, one control per click and a ticked Join to lead to acceptance. I expect a last-words hash for `finished`. The record cannot establish the actual words, elapsed time before the first picture or reason for a failure.

**How should unknowns affect the printed numbers (19–25)?** I take “exactly” literally for Claude's model array, including duplicates. Only complete known pairs contribute to the printed test. Bounds use all pairs, retaining known partners. Raw counts include model mismatches and failures. I follow the output field list, leaving the historical guesses and human filter review outside the JSON. Only the verdicts repeat under `strict`.

## Why two assignments cover every outcome (20–23)

Give every unknown G a yes and every unknown E a no for both agents. Reverse those choices for the other extreme. These attain the largest and smallest differences simultaneously. The same argument gives the A versus E bounds.

Suppose some completion is convincing for G. Changing one answer toward G increases one half's difference and either adds a G-only success or removes an E-only success. Since G leads, the tail in point 22 is the probability of at most e heads in g + e fair tosses. Adding a toss with the same cutoff cannot increase that probability. Removing a toss and lowering the cutoff by one also cannot increase it. Every qualifying shorter sequence still qualifies with either last toss appended. Thus evidence for G stays convincing all the way to the G extreme. The argument reverses for E.

So any possible convincing direction appears at its own extreme. If both extremes agree on a convincing direction, even its least favourable assignment works. If neither is convincing, no assignment works. All other cases are undecided.
