# Failures · public timing floors against a client that reads them

| Field | Value |
|---|---|
| id | `failures-2026-12-24-public-timing-floors` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `implementation` |
| bears_on | [`hypotheses-2026-12-24-r0-sufficient`](../../registry/hypotheses/hypotheses-2026-12-24-r0-sufficient.md); [`hypotheses-2026-12-24-r0-paced`](../../registry/hypotheses/hypotheses-2026-12-24-r0-paced.md); [`hypotheses-2026-12-24-timing-only-public`](../../registry/hypotheses/hypotheses-2026-12-24-timing-only-public.md) |
| lineage | [`proposals/composed-reply-attestation/PROPOSAL.md`](../../proposals/composed-reply-attestation/PROPOSAL.md) at `522b06c`; [`CRITIQUE-rpo-research.md`](../../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) at `80591b5`; [`receipts/r0.receipt.json`](../../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request #25, not yet merged) |
| status | `recorded` |
| what_failed | rule r0 as a whole, [`fixtures/run.mjs`](../../proposals/composed-reply-attestation/fixtures/run.mjs) at `36816e4` |
| expected | Automated replies not supported; the proposal's own § Failure modes names a paced client as the central weakness. |
| observed | Paced group: 10 of 10 supported. Paced `a09` equals screen-reader `s04` in all five fields. Six field edits across three of the proposal's automated cases take acceptance from 1 of 4 to 4 of 4. |
| conditions | As [`failures-2026-12-24-first-input-floor`](../../registry/failures/failures-2026-12-24-first-input-floor.md). |
| reason | `measured_worse`: every input r0 reads is a duration the client controls or a boolean it sets, and the floors are published. |
| salvage | The five-field evidence shape; the paced-automation group and the fewest-edits computation as a test any successor must pass. |
| next | A successor writes its own paced group: the same ten cases, each re-paced to pass the successor's published rule at the least cost to the client. Only a run on that group, on a frozen suite, can supersede this row, with fewer than 10 of 10 supported and no human group losing access against the first proposal's fixture. The ten cases as filed do not count: they were paced to r0, and raising its floors by 1 ms already gives 9 of 10 with no human decision changed. |
