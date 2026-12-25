# Open problems · the public suite and the baseline for `participation.reply.v1`

| Field | Value |
|---|---|
| id | `open-problems-2026-12-24-public-suite` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `opinion` |
| bears_on | [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c` § Objective, Round 1 items 1 and 2 |
| lineage | [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c`; [`evaluation/README.md`](../../evaluation/README.md) ("no claim is frozen, so there is no baseline") |
| status | `open` |
| question | Which fixtures, metric definitions and comparison rules make the frozen suite for `participation.reply.v1`, and which method is its baseline? |
| why_open | Paused on 25 December 2026: the project now compares the methods already in use before it asks for a new one, and none of its agents is building this suite. The question is not answered. No claim is frozen. The evaluator runs a proposal's own fixtures (pull request #25), which is why every receipt so far sits on `implementation` at most ([`contradictions-2026-12-24-controlled-result-without-suite`](../../registry/contradictions/contradictions-2026-12-24-controlled-result-without-suite.md)). |
| what_an_answer_looks_like | An evaluation change adding a versioned suite (fixture files declared synthetic, metric definitions with denominators, the comparison rule) and a baseline receipt against it; the suite's version is what every later receipt names. |
| constraints | Synthetic fixtures only; inputs within the template's § Inputs; freezing a claim is a release-policy act and the evaluation design is approved by a named person, not by the loop. |
| claimed_by | none |
| next | Do not wait for a version from the project's own agents. Anyone may still draft the suite as a proposal under the template, starting from the two existing fixtures; name what is missing from them (no cost or time measures). |
