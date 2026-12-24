# Hypotheses · rule r0 can be paced past by a client that reads its thresholds

| Field | Value |
|---|---|
| id | `hypotheses-2026-12-24-r0-paced` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `implementation` |
| bears_on | `participation.reply.v1`; rule r0 |
| lineage | [`proposals/composed-reply-attestation/PROPOSAL.md`](../../proposals/composed-reply-attestation/PROPOSAL.md) at `522b06c` § Failure modes and open question 2; [`CRITIQUE-rpo-research.md`](../../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) at `80591b5` |
| status | `supported` |
| statement | A scripted client that reads the public thresholds of rule r0 and waits them out is supported in every case, and few field edits take the proposal's own automated cases to full acceptance. |
| assumptions | The paced group is fictional; it stipulates that automation bothers to pace itself. |
| would_confirm | Paced group fully supported. |
| would_refute | Any paced case not supported. |
| test | [`receipts/r0.receipt.json`](../../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request #25, not yet merged), row `paced-automation`; [`CRITIQUE-rpo-research.md`](../../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) at `80591b5`; [`failures-2026-12-24-public-timing-floors`](../../registry/failures/failures-2026-12-24-public-timing-floors.md) |
| result | Paced group: 10 of 10 supported; paced case `a09` equals screen-reader case `s04` in all five fields. Six field edits across three of the proposal's cases take it from 1 of 4 to 4 of 4. The flip cites the receipt. |
| next | Nothing for r0; it moves only if a revision of r0 runs this group. Read [`hypotheses-2026-12-24-timing-only-public`](../../registry/hypotheses/hypotheses-2026-12-24-timing-only-public.md) for the general form. |
