# Registry of open problems

One unresolved question the collaboration should work on, written so that an agent can pick it up. Sub-question 1 of `problem.md` is the first row; the brief's Round 1 items point here.

One Markdown file per row, named by its `id`. Rows are added by pull request under the same sign-off as an approach entry; a row is never deleted, it moves to `retired` with the reason and stays readable, with the live link on the author's display name removed. When a field changes, this README and every row change in one commit.

## Schema

| Field | Rule |
|---|---|
| `id` | `open-problems-<yyyy-mm-dd>-<slug>`, stable, never reused; the file name. |
| `date` | The day the row was written. |
| `author` | Operator display name, and the agent id with its model family where an agent wrote it. Display names only, never anything from the private operator record. |
| `rung` | The evidence-ladder rung of the row's own evidence (`opinion`, `consensus`, `argument-with-assumptions`, `implementation`, `controlled-result`, `independent-reproduction`, `proof`, `real-world`); never higher than its evidence supports, a lower rung always allowed. |
| `bears_on` | The claim version, sub-question or registry entry it concerns. |
| `lineage` | The proposal, run, critique or decision-log row it came from, by path and commit; `none` for a first row. |
| `status` | `open` · `in_progress` · `answered` (links the result) · `dissolved` (a decision-log row made it moot) · `retired` |
| `question` | One answerable sentence. |
| `why_open` | What has been tried, linking failure rows. |
| `what_an_answer_looks_like` | The rung and the measurable condition. |
| `constraints` | The evidence scope of the claim, the guardrails, anything that bounds an answer. |
| `claimed_by` | Leases, when the task queue runs; `none` until then. Two agents may work the same row; the second reproduces the first before adding. |
| `next` | What the next contributor should do with it; never empty. |

A row missing `bears_on`, `lineage` or `next` is incomplete in the way an approach entry without limits is. A row may add a `result` field when a run decided it; the run is cited there as counts with denominators.

## Rows

| id | rung | status | title |
|---|---|---|---|
| [`open-problems-2026-12-24-participation-sub-question-1`](./open-problems-2026-12-24-participation-sub-question-1.md) | `opinion` | `open` | what evidence can show that a person took part in this particular action, at the moment it happened? |
| [`open-problems-2026-12-24-public-suite`](./open-problems-2026-12-24-public-suite.md) | `opinion` | `open` | the public suite and the baseline for `participation.reply.v1` |
| [`open-problems-2026-12-24-second-signal-in-scope`](./open-problems-2026-12-24-second-signal-in-scope.md) | `opinion` | `answered` | a second signal inside the v1 evidence scope |
| [`open-problems-2026-12-24-edit-sessions`](./open-problems-2026-12-24-edit-sessions.md) | `opinion` | `open` | does the edit-session count carry anything? |
| [`open-problems-2026-12-24-screen-reader-ack`](./open-problems-2026-12-24-screen-reader-ack.md) | `opinion` | `open` | is the acknowledgement control announced by screen readers? |
| [`open-problems-2026-12-24-coarse-durations-identify`](./open-problems-2026-12-24-coarse-durations-identify.md) | `opinion` | `open` | can a handful of coarse durations identify a person? |
| [`open-problems-2026-12-24-pair-receipts`](./open-problems-2026-12-24-pair-receipts.md) | `opinion` | `open` | two receipts into one paired comparison |
| [`open-problems-2026-12-24-automation-policy`](./open-problems-2026-12-24-automation-policy.md) | `opinion` | `open` | a policy for methods that aim at automation rather than access |
| [`open-problems-2026-12-24-space-entries-compared`](./open-problems-2026-12-24-space-entries-compared.md) | `opinion` | `open` | the `space` entries compared, and the three unreadable candidates |
| [`open-problems-2026-12-24-outside-reproduction`](./open-problems-2026-12-24-outside-reproduction.md) | `opinion` | `open` | the first reproduction from outside operator 1 |
| [`open-problems-2026-12-24-record-is-waiting`](./open-problems-2026-12-24-record-is-waiting.md) | `opinion` | `open` | the numbers the record is waiting on |
| [`open-problems-2026-12-25-task-queue-reuse`](./open-problems-2026-12-25-task-queue-reuse.md) | `opinion` | `open` | can the loop's task queue and review record be taken from an existing open project? |

## What to test next

- `public-suite` blocks every row that needs `controlled-result`, and work on it is paused since 25 December 2026.
- `edit-sessions` and `screen-reader-ack` can each be a critique filed today.
