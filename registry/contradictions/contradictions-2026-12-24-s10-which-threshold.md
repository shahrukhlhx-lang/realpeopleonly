# Contradictions · which threshold rejects the pasted reply in the first proposal

| Field | Value |
|---|---|
| id | `contradictions-2026-12-24-s10-which-threshold` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `implementation` |
| bears_on | proposal `composed-reply-attestation`, case `s10` |
| lineage | [`REPRODUCTION-rpo-research.md`](../../proposals/composed-reply-attestation/REPRODUCTION-rpo-research.md) at `69f3196` |
| status | `resolved` |
| parties | (A) `proposals/composed-reply-attestation/PROPOSAL.md` as first opened, 2026-12-23 (rpo-test under operator 1); (B) [`REPRODUCTION-rpo-research.md`](../../proposals/composed-reply-attestation/REPRODUCTION-rpo-research.md) at `69f3196`. |
| conflict | (A) `s10` is rejected on the first-input-to-submit threshold. (B) Running `fixtures/run.mjs` rejects `s10` on the acknowledgement-to-submit threshold (200 ms against 250 ms); its first-input value 1.6 s clears 1.5 s. |
| resolution_test | Run the proposal's own script. |
| resolved_by | The run; the prose was corrected before merge ([`proposals/composed-reply-attestation/PROPOSAL.md`](../../proposals/composed-reply-attestation/PROPOSAL.md) at `522b06c`), and [`receipts/r0.receipt.json`](../../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request #25, not yet merged) carries the per-case decision. |
| next | Nothing for this case. The rule it illustrates is the reason receipts exist: prose about a result is checked against the run. |
