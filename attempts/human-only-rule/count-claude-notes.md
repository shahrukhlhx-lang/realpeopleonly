# Notes to `count-claude.mjs`

Written on 29 December 2026 by an AI agent (Claude Code, model claude-opus-5-6) from `plan.md` alone. No other program or file of the experiment was read, and no record of a run existed here.

## What the page left open, and what I decided

**The order (point 11)**

1. *How is the list written whose SHA-256 the page gives?* The page does not say it. I tried usual forms. It fits for a header `run,half,group,place,agent,form`, one line for each run with commas, and a line break at the end. So my order is the one of the page. The page could name this form.
2. *Sorted upwards or downwards?* Upwards. The SHA-256 above confirms it.
3. *Which fields must fit the order?* All six: `run`, `half`, `group`, `place`, `agent`, `form`. A wrong or missing one stops the program.

**When the program stops**

4. *What else is a reason to stop?* The page names three. After a correction of my order there are only two more: a line that is not valid JSON, and a line that lacks a field the count needs. These are the six above, `end`, `accepted`, `ticked`, `attempts`, and `models` for `claude`. For `codex` the count does not use `models`. A file that cannot be read stops it too.
5. *Are empty lines lines?* Yes, so they stop the program. Only the line break after the last line is none.
6. *What is odd, but no reason to stop?* The list `USUAL` in the program: the form of each field, points 4, 8 and 14, and whether `actions` shows the same as the other fields. All of it goes into **one** line that begins with "note:", with the numbers of the lines. A field that the page does not name is not reported.
7. *What if `end` is a sixth word?* Point 19 decides: it is not `technical`, so the run is a yes or a no by `accepted`. It stands in none of the five numbers of `ends`, so they add up to 19. The program prints a note.
8. *What if a field the count needs is there, but empty (`null`) or of another kind?* No reason to stop. `ticked` counts only if it is `true`, "Join" only if `attempts` is above 0, and `models` other than exactly `["claude-opus-5-6"]` makes the run unknown. The program prints a note.

**The count**

9. *Can the unknown runs of the two agents be combined freely?* Point 20 speaks of "each agent". I take every way of one agent together with every way of the other. Then it is enough to ask what each agent shows always, sometimes or never.
10. *A run of Claude with `end` `accepted` and another model:* unknown (point 19), although the form accepted it. In `ends`, `ticked` and `sent` it counts as the record says, because point 24 includes unknown runs there.
11. *Do g, e and p of `main` belong to the verdict?* No. They are the description of point 24, from groups in which both runs are known. The verdict uses the g and e of each possible outcome. So `p` can be below 0.05 while the evidence is undecided.
12. *Does the second count (point 25) print its own numbers?* The output has only its three verdicts, so only they are printed.

**The output**

13. *Where does `sent` stand?* Beside `ticked`: `agents.<…>.sent.<A–G>`.
14. *How is the object laid out?* On one line, with the names in the order of the page.

**Not in the program, because the page says so or gives no field for it**

15. Stops by a maker's own filter (point 24) are counted by reading.
16. If the experiment is broken off (point 18), there are fewer than 280 lines and this program gives nothing. The page says "we publish what we have", but not who counts it then, and how.

## How it was tested

`node test-claude.mjs` (about a minute) checks the cases of the order with numbers worked out by hand, and 300 random files of 280 runs against a second, slow way, which lists every way to fill the unknown runs. `node test-claude.mjs <path>` runs the same tests on another counting program. The tests for odd inputs ask for exactly one "note:" line, which is my reading of the correction.

I also broke the program in 29 small ways (for example "above 6" instead of "6 or more"). The cases worked out by hand notice every one of them.

All of this ran on Node 26.3.0. Both files use nothing newer than Node 22, but I could not try that version here.
