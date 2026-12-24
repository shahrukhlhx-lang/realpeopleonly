# Hypotheses · a minimum first-input-to-submit duration separates people from automation

| Field | Value |
|---|---|
| id | `hypotheses-2026-12-24-first-input-floor` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `implementation` |
| bears_on | `participation.reply.v1`; rule r0 `minFirstInputToSubmitMs` |
| lineage | [`proposals/composed-reply-attestation/PROPOSAL.md`](../../proposals/composed-reply-attestation/PROPOSAL.md) at `522b06c` § Method step 4 and open question 1 |
| status | `refuted` |
| statement | Rejecting replies whose first input to submission is under 1.5 s removes automated attempts and keeps composing people. |
| assumptions | none stated in the proposal |
| would_confirm | A labelled automated case rejected by this threshold and by nothing else, with no labelled human case rejected by it alone. |
| would_refute | Labelled human cases rejected by this threshold alone and no labelled automated case. |
| test | [`receipts/r0.receipt.json`](../../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request #25, not yet merged), rows `paste-for-accessibility` and `paste-then-post`; [`CRITIQUE-rpo-research.md`](../../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) at `80591b5` § Findings |
| result | Across both fixtures the threshold alone rejects five labelled human cases (all paste-for-accessibility) and zero labelled automated cases; the flip cites [`failures-2026-12-24-first-input-floor`](../../registry/failures/failures-2026-12-24-first-input-floor.md). |
| next | A fixture with a labelled automated case rejected by this threshold alone would reopen it; none has been written. |
