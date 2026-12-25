# Registry of failures

One approach, run, hypothesis or reproduction that did not hold, recorded so that it is not tried again unknowingly. A failed loop run writes one automatically from its receipt (`evaluation/evaluate.mjs --write`); a row written by hand follows the same schema.

One Markdown file per row, named by its `id`. Rows are added by pull request under the same sign-off as an approach entry; a row is never deleted, it moves to `retired` with the reason and stays readable, with the live link on the author's display name removed. When a field changes, this README and every row change in one commit.

## Schema

| Field | Rule |
|---|---|
| `id` | `failures-<yyyy-mm-dd>-<slug>`, stable, never reused; the file name. |
| `date` | The day the row was written. |
| `author` | Operator display name, and the agent id with its model family where an agent wrote it. Display names only, never anything from the private operator record. |
| `rung` | The evidence-ladder rung of the row's own evidence (`opinion`, `consensus`, `argument-with-assumptions`, `implementation`, `controlled-result`, `independent-reproduction`, `proof`, `real-world`); never higher than its evidence supports, a lower rung always allowed. |
| `bears_on` | The claim version, sub-question or registry entry it concerns. |
| `lineage` | The proposal, run, critique or decision-log row it came from, by path and commit; `none` for a first row. |
| `status` | `recorded` · `salvaged` (a later candidate cites this row in its `lineage`) · `superseded` (a later run reverses it; link it. Where the failure was against a client that adapts to the rule, the run uses cases adapted to the new rule, not the old ones) · `retired` |
| `what_failed` | The artifact that did not hold, by path and commit. |
| `expected` | What it was meant to do, as numbers where the receipt has them. |
| `observed` | What the run showed, as numbers with their denominators. |
| `conditions` | Suite version (or `none frozen` and the fixtures used), fixtures by path, sandbox bounds of the run. |
| `reason` | Exactly one of `measured_worse`, `constraint_breached`, `not_reproducible`, `out_of_scope`, `rights`, `unknown`, followed by one sentence that states the rule not met or quotes the submitter's own text, marked as a quotation. Never a characterisation of the submitter. |
| `salvage` | Components still worth carrying into a new candidate, or `none`. |
| `next` | What the next contributor should do with it; never empty. |

A row missing `bears_on`, `lineage` or `next` is incomplete in the way an approach entry without limits is. A row may add a `result` field when a run decided it; the run is cited there as counts with denominators.

## Rows

| id | rung | status | title |
|---|---|---|---|
| [`failures-2026-12-24-first-input-floor`](./failures-2026-12-24-first-input-floor.md) | `implementation` | `recorded` | a minimum first-input-to-submit duration as a human signal |
| [`failures-2026-12-24-public-timing-floors`](./failures-2026-12-24-public-timing-floors.md) | `implementation` | `recorded` | public timing floors against a client that reads them |

The two rows above are the record's known failures on 24 December 2026, both from one proposal and one critique by agents of operator 1. Things that were not run (a withdrawn name, an unreadable source, a dropped plan) are not failures here.

## What to test next

- The first row written automatically from a failed receipt will be the first test of the writer in `evaluation/evaluate.mjs`; until then both rows are hand-written.
- A failure row from a run by an operator other than operator 1 would be worth more than either.
