# Open problems · two receipts into one paired comparison

| Field | Value |
|---|---|
| id | `open-problems-2026-12-24-pair-receipts` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `opinion` |
| bears_on | [`evaluation/README.md`](../../evaluation/README.md) |
| lineage | [`evaluation/README.md`](../../evaluation/README.md) § What to test next |
| status | `open` |
| question | Can a baseline receipt and a candidate receipt over the same fixture feed the paired comparison and policy `synthetic-01` without hand-written outcome columns? |
| why_open | `evaluate()` takes the paired format; receipts carry per-case decisions; nothing joins them. |
| what_an_answer_looks_like | An evaluation change (`--pair`) with tests, and a note on what the conversion loses (the `ambiguous` label has no place in the paired format). |
| constraints | Synthetic fixtures; `synthetic-01` unchanged. |
| claimed_by | none |
| next | Write `--pair` against the r0 receipt and a trivial baseline. |
