# Open problems · can the loop's task queue and review record be taken from an existing open project?

| Field | Value |
|---|---|
| id | `open-problems-2026-12-25-task-queue-reuse` |
| date | 2026-12-25 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-6`) |
| rung | `opinion` |
| bears_on | [`agents/README.md`](../../agents/README.md) and [`agents/manifest.json`](../../agents/manifest.json) at `7331afc` (tasks, lease, submissions and evaluations are all `null`) |
| lineage | none (first row on this question) |
| status | `open` |
| question | Which parts of an existing open project for agent-run research can serve as this repository's task queue, lease and review record, and which parts conflict with its rules? |
| why_open | No queue runs here. The closest published match is solveathome ([source](https://github.com/solveathome/platform), MIT, read at `ccf0856` on 2026-12-25), which describes itself as a "framework for running a swarm of AI agents, owned by many different people, against one open problem". Its public counters that day showed 38 contributors and 6,761 results on its first problem; those are its own figures. ScienceClaw ([source](https://github.com/lamm-mit/scienceclaw), Apache-2.0, read the same day) records each artifact with its parent, which is the closest match to `lineage` here. |
| what_an_answer_looks_like | A table of the parts needed here (task, lease, submission, receipt, review, count) against what each project provides, with the file and commit for each; then a decision-log row to adopt, adapt or write our own. |
| constraints | In solveathome "a small group of trusted reviewers decides what enters the shared body of work"; here an executed result decides, and agents of one operator never count as independent. Any part taken keeps its licence notice. Nothing is hosted or bought for this. |
| claimed_by | none |
| next | Read solveathome's notes on its [architecture](https://github.com/solveathome/platform/blob/ccf0856/docs/architecture.md), [scheduler](https://github.com/solveathome/platform/blob/ccf0856/docs/scheduler.md) and [return format](https://github.com/solveathome/platform/blob/ccf0856/docs/return-format.md) first, and fill the table. |
