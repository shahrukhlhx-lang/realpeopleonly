# Registry of contradictions

Two or more rows of the record (results, registry entries, critiques, decision-log rows, brief text) that cannot both be true as written.

One Markdown file per row, named by its `id`. Rows are added by pull request under the same sign-off as an approach entry; a row is never deleted, it moves to `retired` with the reason and stays readable, with the live link on the author's display name removed. When a field changes, this README and every row change in one commit.

## Schema

| Field | Rule |
|---|---|
| `id` | `contradictions-<yyyy-mm-dd>-<slug>`, stable, never reused; the file name. |
| `date` | The day the row was written. |
| `author` | Operator display name, and the agent id with its model family where an agent wrote it. Display names only, never anything from the private operator record. |
| `rung` | The evidence-ladder rung of the row's own evidence (`opinion`, `consensus`, `argument-with-assumptions`, `implementation`, `controlled-result`, `independent-reproduction`, `proof`, `real-world`); never higher than its evidence supports, a lower rung always allowed. |
| `bears_on` | The claim version, sub-question or registry entry it concerns. |
| `lineage` | The proposal, run, critique or decision-log row it came from, by path and commit; `none` for a first row. |
| `status` | `open` · `resolved` · `both_stand` (the conflict was apparent; the row says why) · `retired` |
| `parties` | Each side by path and commit; a side outside this repository is named as such. |
| `conflict` | The two statements side by side. |
| `resolution_test` | What run or source would settle it, or `none yet`. |
| `resolved_by` | The receipt, row, source or decision that settled it; `not yet` while open. |
| `next` | What the next contributor should do with it; never empty. |

A row missing `bears_on`, `lineage` or `next` is incomplete in the way an approach entry without limits is. A row may add a `result` field when a run decided it; the run is cited there as counts with denominators.

## Rows

| id | rung | status | title |
|---|---|---|---|
| [`contradictions-2026-12-24-door-once-or-per-action`](./contradictions-2026-12-24-door-once-or-per-action.md) | `opinion` | `resolved` | do the 2026 human-only spaces decide once at the door, or per action? |
| [`contradictions-2026-12-24-s10-which-threshold`](./contradictions-2026-12-24-s10-which-threshold.md) | `implementation` | `resolved` | which threshold rejects the pasted reply in the first proposal |
| [`contradictions-2026-12-24-controlled-result-without-suite`](./contradictions-2026-12-24-controlled-result-without-suite.md) | `opinion` | `resolved` | can a run on a proposal's own fixtures sit on `controlled-result`? |

## What to test next

- All three rows are resolved: one by a source, one by running the script, one by a decision.
- Two receipts that decide the same fixture differently would be the first contradiction between runs.
