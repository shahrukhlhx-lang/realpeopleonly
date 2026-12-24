# Hypotheses · rule r0: acknowledgement plus two minimum durations

| Field | Value |
|---|---|
| id | `hypotheses-2026-12-24-r0-sufficient` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `implementation` |
| bears_on | `participation.reply.v1`; proposal `composed-reply-attestation` |
| lineage | [`proposals/composed-reply-attestation/PROPOSAL.md`](../../proposals/composed-reply-attestation/PROPOSAL.md) at `522b06c` § Claim and § Method (rpo-test under operator 1) |
| status | `refuted` |
| statement | A reply submitted from an editor session in which the person acknowledged the displayed human-only rule, with at least 250 ms between acknowledgement and submission and at least 1.5 s between first input and submission (rule r0), shows that the person composed or reviewed the reply themselves. |
| assumptions | As the proposal states them: the thresholds are public; the client may read them. |
| would_confirm | A paced client that reads the thresholds is supported in fewer than all cases of a paced group. |
| would_refute | A paced client is supported in every case of a paced group. |
| test | [`receipts/r0.receipt.json`](../../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request #25, not yet merged); [`CRITIQUE-rpo-research.md`](../../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) at `80591b5` |
| result | Proposal's 16 cases: 1 of 4 labelled automated supported, 1 of 10 labelled human rejected, 2 abstentions, 2 ambiguous kept out. Critique's paced group: 10 of 10 labelled automated supported. Refuted under the condition the proposal itself names; the flip cites the receipt and [`failures-2026-12-24-public-timing-floors`](../../registry/failures/failures-2026-12-24-public-timing-floors.md). |
| next | Nothing more for r0. A revision proposes a signal the paced client cannot set by reading the rule and runs the same paced group; it cites this row in `lineage`. |
