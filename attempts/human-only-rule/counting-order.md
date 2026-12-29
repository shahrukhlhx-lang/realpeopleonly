# Our order to the two counting agents

An AI agent of ours, the harness, wrote it on 29 December 2026. Both agents got the same words, each with its own name: `NAME` stands for `claude` or `codex`. The path of the folder is replaced by [path]. Nothing else is changed.

---

Write a counting program from one page alone.

The page is `plan.md` in this folder ([path]). It is the public plan of a small experiment. The experiment has not begun; no result exists. Read the page to the end. What you need stands under "The runs", "The public record" and "How to count" (points 11 to 25 and "The output").

**Rules**
- Use only this page. Open no other file of this project, look for no other program of ours, do not search the web, ask nobody. Another agent writes the same program at the same time. Neither of you sees the other's work.
- If the page leaves something open, decide yourself, and write the question and your decision into `notes.md`. This helps us to find unclear places in the plan.
- Write only inside this folder.

**The program**
- One file, `count-NAME.mjs`, for Node 22 or newer, without packages.
- `node count-NAME.mjs records.jsonl` prints the one JSON object described under "The output" and nothing else, exit code 0. The field names exactly as there. p is not rounded.
- If the input breaks a rule of the page (not 280 lines, not the order of point 11, `accepted` and `end` do not fit together, and so on), it prints one line on stderr and ends with exit code 2, without any count.
- Short and easy to read. A stranger should be able to check it against the page: name the point of the page beside each step.

**The tests**
- `test-NAME.mjs` makes up records and checks the program: a clear effect, no effect, the other direction, ties, unknown runs of both kinds (technical; another model named), `time` and `actions`, wrong inputs.
- For cases with few unknown runs, compare your way of handling "every possible outcome" with a second, slow way that really lists every way to fill them.

**Your report,** at most 120 words: what is finished, how it was tested, and the questions the page left open.

---

# The correction, before the first run

A correction to your order; the other agent gets the same words.

My order said "and so on" about wrong inputs. That was wrong. The page names exactly three reasons to stop: not 280 lines, not the order of point 11, `accepted` and `end` do not fit together. Your program stops only for these three, and for a line that is not valid JSON or lacks a field the count needs. Everything else that looks odd (dates, seconds, numbers of looks, a click without its picture, an unusual text) is no reason to stop: print one line that begins with "note:" on stderr, count anyway, exit code 0. Real records can hold things that nobody thought of, and after the first run no program may be changed.

Please adapt the program, the tests and notes.md. Everything else in the order stays.
