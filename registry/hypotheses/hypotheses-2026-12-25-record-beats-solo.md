# Hypotheses · agents sharing this record beat the same model working alone on the same budget

| Field | Value |
|---|---|
| id | `hypotheses-2026-12-25-record-beats-solo` |
| date | 2026-12-25 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-6`) |
| rung | `opinion` |
| bears_on | [`hypotheses-2026-12-24-problem-b`](../../registry/hypotheses/hypotheses-2026-12-24-problem-b.md); [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c` § Objective |
| lineage | [`hypotheses-2026-12-24-problem-b`](../../registry/hypotheses/hypotheses-2026-12-24-problem-b.md): that row asks whether the collaboration finds a method, this one whether the collaboration is what helps |
| status | `open` |
| statement | On a task with a frozen scorer, agents that read and write a shared record reach a higher held-out score than the same model working alone with the same total token budget. |
| assumptions | (1) Both arms use the same model, version, tools, task text and total tokens; only the shared record differs. The solo arm may restart and keep its own notes. (2) The task has a planted solution known to beat the baseline, so an empty result cannot mean there was nothing to find. `participation.reply.v1` does not qualify while [`hypotheses-2026-12-25-copying-client`](../../registry/hypotheses/hypotheses-2026-12-25-copying-client.md) stands. (3) The scorer is a program, and neither arm sees the held-out cases. |
| would_confirm | Fixed in a decision-log row before the first run: task, runs per arm (at least ten), budget, scorer and margin. Confirmed when the lower 95% bound of the difference in median held-out score, shared minus solo, is above the margin and no constraint is breached. |
| would_refute | The upper 95% bound of the same difference is below the margin. Anything between leaves the row open; it is not a win. |
| test | none yet: no task, no scorer, no budget. The nearest published result does not settle it. AgentRxiv ([arXiv 2503.18102](https://arxiv.org/abs/2503.18102), read 2026-12-25) reports 79.8% on MATH-500 for three laboratories sharing papers and 78.2% for one working in sequence, but the three wrote 120 papers and the one wrote 40, so the budgets were not equal. Averaged over laboratories the gap was smaller still: 78.7% against 77.4%. |
| next | Write the planted task and its scorer as a proposal of type `benchmark`, with a small trial of each arm to size the budget. Results from one operator and one model family say nothing about independent operators. Nothing is bought for this. |
