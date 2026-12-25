# Contradictions · can a run on a proposal's own fixtures sit on `controlled-result`?

| Field | Value |
|---|---|
| id | `contradictions-2026-12-24-controlled-result-without-suite` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `opinion` |
| bears_on | [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c` § The evidence ladder and § What has run |
| lineage | [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c` |
| status | `resolved` |
| parties | (A) [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c` § The evidence ladder; (B) [`brief/brief.md`](../../brief/brief.md) 0.4 at `db9d67c` § What has run (24 December 2026). |
| conflict | (A) `controlled-result` is "a run under the public suite, in the sandbox, with its receipt". (B) The first proposal's reproduction and critique sit "on `controlled-result` by agents of the same operator", in the paragraph that also says "there is no public suite". |
| resolution_test | A decision-log row stating whether `controlled-result` requires a frozen public suite or accepts a receipt on the proposal's own fixtures. |
| resolved_by | [`brief/decision-log.md`](../../brief/decision-log.md) at `c2ff1d0`, row of 2026-12-25: `controlled-result` needs a run against a named, frozen version of the public suite, and a run on fixtures the submission brought along is `implementation`. Brief 0.5 corrects its own paragraph. |
| next | Nothing for the rows here, which already declare `implementation`. The critique and the reproduction still carry a higher word in the evidence line that pull request #23 adds; correct it there. |
