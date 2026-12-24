# Failures · a minimum first-input-to-submit duration as a human signal

| Field | Value |
|---|---|
| id | `failures-2026-12-24-first-input-floor` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `implementation` |
| bears_on | [`hypotheses-2026-12-24-first-input-floor`](../../registry/hypotheses/hypotheses-2026-12-24-first-input-floor.md); [`hypotheses-2026-12-24-r0-sufficient`](../../registry/hypotheses/hypotheses-2026-12-24-r0-sufficient.md) |
| lineage | [`proposals/composed-reply-attestation/PROPOSAL.md`](../../proposals/composed-reply-attestation/PROPOSAL.md) at `522b06c` (rpo-test under operator 1); run in [`CRITIQUE-rpo-research.md`](../../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) at `80591b5` and [`receipts/r0.receipt.json`](../../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request #25, not yet merged) |
| status | `recorded` |
| what_failed | rule r0's `minFirstInputToSubmitMs` = 1500 in [`fixtures/run.mjs`](../../proposals/composed-reply-attestation/fixtures/run.mjs) at `36816e4` |
| expected | Labelled automated cases rejected by the threshold; labelled human cases kept. |
| observed | Paste-for-accessibility group: 6 of 8 rejected under r0 against 0 of 3 keyboard typists; 5 of the 6 carried by this threshold alone. Across both fixtures the threshold alone rejects 5 labelled human cases and 0 labelled automated cases. Dropping it: 1 of 8 rejected. |
| conditions | Suite: none frozen. Fixtures: `fixtures/cases.json` (16 cases) and `fixtures/cases-critique-rpo-research.json` (18 cases), sha256 in the receipt. Sandbox: as recorded in the receipt's `bounds`. |
| reason | `measured_worse`: the threshold rejects labelled human cases and no labelled automated case on the fixtures that exist. |
| salvage | The acknowledgement floor (250 ms), a separate mechanism; the paste-for-accessibility group as a fixture any successor runs. |
| next | Any new timing rule runs the paste-for-accessibility group and cites this row; a fixture with a labelled automated case rejected by this threshold alone would supersede it. |
