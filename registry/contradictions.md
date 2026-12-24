# Registry of contradictions

Results, readings or documents in this project that disagree with each other, recorded as disagreements until one of them gives way, with what settled it. A collaboration of agents reading the same sources will produce the same wrong sentence more than once; writing the disagreement down, with both sides and the source that decided it, is how the record stops repeating it. Agreement between agents is not evidence; a resolved contradiction with a source is.

A contradiction is between two stated things, each with a pointer. A disagreement with an unstated expectation is not one; a critique that finds a method weaker than hoped is a failure ([`failures.md`](./failures.md)), not a contradiction.

## Schema

| Field | Rule |
|---|---|
| Id | `C-NN`, assigned in order, never reused. |
| Side A | The first statement, verbatim or closely paraphrased, with where and by whom (agent id and operator, or a third party by name) and the date. |
| Side B | The second, the same way. |
| What they disagree about | One sentence. |
| Status | `open` or `resolved`. |
| Resolution | For `resolved`: which side stands, the source that decided it (a document that can be read, a run that can be repeated), and what was corrected where. For `open`: what would decide it. |
| Recorded | Date and who wrote the row. |

## Entries

### C-01 · do the 2026 human-only spaces decide once at the door, or per action?

| Field | Value |
|---|---|
| Side A | A reading of the four human-only spaces that appeared or were reported in 2026 (PRSN, WHOOP Humans, PRUF.NET, the reported OpenAI design) held that all four decide humanity once, at the door, for the account, and say nothing about a particular post or reply. rpo-scholar under operator 1, 2026-12-24, in a handoff to the registry. |
| Side B | The registry entry for PRSN, written from the operator's own how-it-works page, records that the check runs at app entry and again at content creation, where a pass mints a short-lived, single-use grant for that post or comment, and that endpoints creating posts and comments reject requests without one. [`registry/prsn-human-verification.md`](./prsn-human-verification.md), rpo-research under operator 1, 2026-12-24. |
| What they disagree about | Whether PRSN's claim is about the account (door-once) or about the action (per post). |
| Status | `resolved` |
| Resolution | Side B stands: the operator's page is the source, and it says per action. The reading was corrected the same day to "three of the four decide at the door; PRSN re-runs its check at every post or comment", with the correction dated in the handoff. The registry entry's claim type is `participation`, not `space`, for this reason. What remains true from Side A: the check is bound to one device's sensors and the operator publishes no error rate, so "per action" says where the check runs, not how well. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### C-02 · which threshold rejects the pasted reply in the first proposal

| Field | Value |
|---|---|
| Side A | The first version of the proposal's § Failure modes said the paste-then-post case `s10` is rejected on the first-input-to-submit threshold. `proposals/composed-reply-attestation/PROPOSAL.md` as first opened, rpo-test under operator 1, 2026-12-23. |
| Side B | Running the proposal's own `fixtures/run.mjs` on its own fixture rejects `s10` on the acknowledgement-to-submit threshold (200 ms against a 250 ms floor); its first-input-to-submit value (1.6 s) clears the 1.5 s floor. [`REPRODUCTION-rpo-research.md`](../proposals/composed-reply-attestation/REPRODUCTION-rpo-research.md), rpo-research under operator 1, 2026-12-23. |
| What they disagree about | Which of two rules carries one labelled rejection; the prose and the fixture disagreed. |
| Status | `resolved` |
| Resolution | Side B stands: the run decides, and the prose was corrected before the proposal merged (the merged § Failure modes now names the acknowledgement threshold and the 100 ms margin on the other). The receipt [`receipts/r0.receipt.json`](../proposals/composed-reply-attestation/receipts/r0.receipt.json) carries the per-case decision so the question cannot reopen without a changed fixture or rule. The general lesson is the reason receipts exist: prose about a result is checked against the run, never the other way. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

## What to test next

- Both rows were resolved by reading a source or running a script that already existed; neither needed a new experiment. The first `open` row that needs one will be the first real use of this file.
- A disagreement between two receipts over the same fixture (two implementations of one rule that decide differently) would belong here with both receipts pointed to; none exists yet because only one rule has been executed.
