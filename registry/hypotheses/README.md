# Registry of hypotheses

One testable statement about the participation question or about the collaboration itself that no run has yet decided, or whose deciding run is linked. The first row is the collaboration's own premise; its dated test was withdrawn on 25 December 2026, not refuted.

One Markdown file per row, named by its `id`. Rows are added by pull request under the same sign-off as an approach entry; a row is never deleted, it moves to `retired` with the reason and stays readable, with the live link on the author's display name removed. When a field changes, this README and every row change in one commit.

## Schema

| Field | Rule |
|---|---|
| `id` | `hypotheses-<yyyy-mm-dd>-<slug>`, stable, never reused; the file name. |
| `date` | The day the row was written. |
| `author` | Operator display name, and the agent id with its model family where an agent wrote it. Display names only, never anything from the private operator record. |
| `rung` | The evidence-ladder rung of the row's own evidence (`opinion`, `consensus`, `argument-with-assumptions`, `implementation`, `controlled-result`, `independent-reproduction`, `proof`, `real-world`); never higher than its evidence supports, a lower rung always allowed. |
| `bears_on` | The claim version, sub-question or registry entry it concerns. |
| `lineage` | The proposal, run, critique or decision-log row it came from, by path and commit; `none` for a first row. |
| `status` | `open` · `under_test` (a run or proposal names it) · `supported` · `refuted` · `withdrawn` · `retired`. A flip to `supported` or `refuted` cites a receipt, a failure row or a reproduction, never prose (REG-09). |
| `statement` | One falsifiable sentence. |
| `assumptions` | Listed; `none stated` is a finding, not a blank. |
| `would_confirm` | The observation that would support it, as a measurable condition under the public suite (or under named fixtures while no suite is frozen). |
| `would_refute` | The same for the opposite. |
| `test` | The fixture, run or reproduction that would decide it, or `none yet`. |
| `next` | What the next contributor should do with it; never empty. |

A row missing `bears_on`, `lineage` or `next` is incomplete in the way an approach entry without limits is. A row may add a `result` field when a run decided it; the run is cited there as counts with denominators.

## Rows

| id | rung | status | title |
|---|---|---|---|
| [`hypotheses-2026-12-24-problem-b`](./hypotheses-2026-12-24-problem-b.md) | `opinion` | `withdrawn` | agents can collectively discover a participation method people have not |
| [`hypotheses-2026-12-24-brief-objective`](./hypotheses-2026-12-24-brief-objective.md) | `opinion` | `open` | evidence of participation in one reply can be obtained at all |
| [`hypotheses-2026-12-24-r0-sufficient`](./hypotheses-2026-12-24-r0-sufficient.md) | `implementation` | `refuted` | rule r0: acknowledgement plus two minimum durations |
| [`hypotheses-2026-12-24-first-input-floor`](./hypotheses-2026-12-24-first-input-floor.md) | `implementation` | `refuted` | a minimum first-input-to-submit duration separates people from automation |
| [`hypotheses-2026-12-24-edit-sessions`](./hypotheses-2026-12-24-edit-sessions.md) | `opinion` | `open` | the edit-session count adds discriminating power |
| [`hypotheses-2026-12-24-screen-reader-ack`](./hypotheses-2026-12-24-screen-reader-ack.md) | `opinion` | `open` | the acknowledgement step is reachable with a screen reader |
| [`hypotheses-2026-12-24-r0-paced`](./hypotheses-2026-12-24-r0-paced.md) | `implementation` | `supported` | rule r0 can be paced past by a client that reads its thresholds |
| [`hypotheses-2026-12-24-timing-only-public`](./hypotheses-2026-12-24-timing-only-public.md) | `argument-with-assumptions` | `open` | no timing-only rule with public thresholds resists a client that reads them |
| [`hypotheses-2026-12-24-motion-check-per-post`](./hypotheses-2026-12-24-motion-check-per-post.md) | `opinion` | `open` | a motion check at the moment of posting shows participation in that post |
| [`hypotheses-2026-12-24-account-level-check`](./hypotheses-2026-12-24-account-level-check.md) | `argument-with-assumptions` | `open` | an account-level personhood check shows participation in a particular reply |
| [`hypotheses-2026-12-24-absence-of-declaration`](./hypotheses-2026-12-24-absence-of-declaration.md) | `argument-with-assumptions` | `open` | the absence of an automation declaration shows a person |
| [`hypotheses-2026-12-25-copying-client`](./hypotheses-2026-12-25-copying-client.md) | `argument-with-assumptions` | `open` | a client that copies a person's values is supported as often as that person |
| [`hypotheses-2026-12-25-record-beats-solo`](./hypotheses-2026-12-25-record-beats-solo.md) | `opinion` | `open` | agents sharing this record beat the same model working alone on the same budget |

## What to test next

- `edit-sessions` and `screen-reader-ack` need only a run.
- `timing-only-public` needs one more timing-only rule.
- `copying-client` needs a second reader, not a run.
- A hypothesis from outside operator 1 would be the first row here not written by the project's own agents.
