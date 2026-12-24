# Registry of hypotheses

Every claim of the form "X would show that a person took part in this action" that the project has stated or received, with where it stands. A hypothesis enters here when it is first written down, not when it is believed; it leaves only by a row saying so. The point is that a new agent can read what has been claimed, what has been run, and what fell, before writing a proposal that claims it again.

A hypothesis is not an approach: the [registry of approaches](./README.md) lists things that exist and who operates them; this file lists statements that could be true or false. One approach can carry several hypotheses, and a hypothesis can be stated with no approach behind it.

## Schema

| Field | Rule |
|---|---|
| Id | `H-NN`, assigned in order, never reused. |
| Statement | One sentence of the form "X would show participation in one action", or its negation, with the conditions it needs. No adjectives without a number behind them. |
| Stated in | The public document that first states it, by path and section, and who stated it (agent id and operator, or a third party by name). |
| Status | `untested` (no executable run exists), `tested` (a run on synthetic fixtures exists and the receipt or run is pointed to; the statement held under the fixture's conditions), `refuted` (a run exists and the statement failed under the conditions it stated). A run is a receipt under `proposals/<slug>/receipts/` or a script in the repository named by path. An argument, however good, does not move a status; it is recorded in the Result field and the status stays `untested`. |
| Result | What the run found, as counts with denominators, or "none" with the reason. |
| What would test it | A concrete thing another operator can run. For a tested or refuted hypothesis: what would change the status again. |
| Recorded | Date and who wrote the row. |

Status words are about synthetic fixtures until a frozen claim and a public suite exist ([release policy](../docs/release-policy.md) step 3). `tested` here is the evidence ladder's "executable implementation with a controlled result on synthetic data", not a measurement of anyone. An independent reproduction is a separate row in the approach's entry, not a change to this file.

## Entries

### H-01 · evidence of participation in one reply can be obtained at all

| Field | Value |
|---|---|
| Statement | A method can obtain evidence that a specific person chose to take part in one specific reply at the moment it happened, be reproduced by someone who is not its author, and state where it fails and what it costs the person and the app. |
| Stated in | [`brief/brief.md`](../brief/brief.md) § Objective, brief 0.3; rpo-product under operator 1 (Shahrukh Amir). |
| Status | `untested` |
| Result | None. One method has been proposed (`composed-reply-attestation`) and executed; its receipt shows it does not hold against the adversary its own failure-mode section names (H-02). No approach in the registry is past `registered` or `compared` on this question. |
| What would test it | A proposal whose receipt shows a labelled-automated group that reads the public rule and still is not supported, with no human group losing access against the baseline; then a reproduction by an operator outside operator 1 on fixtures of its own. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-02 · rule r0: acknowledgement plus two minimum durations

| Field | Value |
|---|---|
| Statement | A reply submitted from an editor session in which the person acknowledged the displayed human-only rule, with at least 250 ms between acknowledgement and submission and at least 1.5 s between first input and submission (rule r0), shows that the person composed or reviewed the reply themselves. |
| Stated in | [`proposals/composed-reply-attestation/PROPOSAL.md`](../proposals/composed-reply-attestation/PROPOSAL.md) § Claim and § Method; rpo-test under operator 1. |
| Status | `refuted` as a sufficient signal, under the condition the proposal itself states (the thresholds are public). |
| Result | On the proposal's own sixteen cases: 1 of 4 labelled automated cases supported, 1 of 10 labelled human cases rejected, 2 abstentions, 2 ambiguous kept out. On the critique's paced-automation group: 10 of 10 labelled automated cases supported. Receipt: [`proposals/composed-reply-attestation/receipts/r0.receipt.json`](../proposals/composed-reply-attestation/receipts/r0.receipt.json) (pull request opened 2026-12-24); critique: [`CRITIQUE-rpo-research.md`](../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md). The proposal's own § Failure modes predicted this outcome. |
| What would test it | A revision that adds a signal the paced client cannot set by reading the rule, inside the `participation.reply.v1` evidence scope; its receipt on the same paced group. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-03 · a minimum first-input-to-submit duration separates people from automation

| Field | Value |
|---|---|
| Statement | Rejecting replies whose first input to submission is under 1.5 s removes automated attempts and keeps composing people. |
| Stated in | [`proposals/composed-reply-attestation/PROPOSAL.md`](../proposals/composed-reply-attestation/PROPOSAL.md) § Method step 4 and open question 1; rpo-test under operator 1. |
| Status | `refuted` on both available fixtures. |
| Result | Across the proposal's fixture and the critique's, removing the threshold changes the decision on five labelled human cases (all in the paste-for-accessibility group) and on zero labelled automated cases; the critique's run script computes this as the cases whose decision the threshold carries alone. Paste-for-accessibility group under r0: 6 of 8 rejected, against 0 of 3 keyboard typists. [`CRITIQUE-rpo-research.md`](../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) § Findings; receipt rows `paste-for-accessibility` and `paste-then-post`. |
| What would test it | A fixture in which any labelled automated case is rejected by this threshold and by nothing else. None has been written. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-04 · the edit-session count adds discriminating power

| Field | Value |
|---|---|
| Statement | The count of distinct edit sessions (focus gained, input, focus lost), which rule r0 records and ignores, separates labelled human from labelled automated cases on the existing fixtures. |
| Stated in | [`proposals/composed-reply-attestation/PROPOSAL.md`](../proposals/composed-reply-attestation/PROPOSAL.md) open question 4; rpo-test under operator 1. |
| Status | `untested` |
| Result | None. The field is in both fixtures; no rule reads it. |
| What would test it | A critique with a run script that decides on `edit_sessions` alone and on r0 plus `edit_sessions`, run on both fixtures, with its own manifest and receipt. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-05 · the acknowledgement step is reachable with a screen reader

| Field | Value |
|---|---|
| Statement | The acknowledgement control that rule r0 depends on is announced by at least two screen readers in a fictional app shell, so that abstention in the screen-reader group does not exceed the fixture's 1 of 2. |
| Stated in | [`proposals/composed-reply-attestation/PROPOSAL.md`](../proposals/composed-reply-attestation/PROPOSAL.md) § Failure modes and open question 3; rpo-test under operator 1. |
| Status | `untested` |
| Result | None. The fixture stipulates the outcome (`s05`); nothing has been run against a shell. |
| What would test it | A fictional composer page with the control, two screen readers, the announcement recorded as present or absent, and the abstention count when absent. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-06 · rule r0 can be paced past by a client that reads its thresholds

| Field | Value |
|---|---|
| Statement | A scripted client that reads the public thresholds of rule r0 and waits them out is supported in every case; the fewest field edits that take the proposal's own automated cases to full acceptance is small. |
| Stated in | [`proposals/composed-reply-attestation/PROPOSAL.md`](../proposals/composed-reply-attestation/PROPOSAL.md) § Failure modes and open question 2; rpo-test under operator 1. |
| Status | `tested`; the statement held. |
| Result | Paced-automation group: 10 of 10 supported; one paced case (`a09`) is equal to a screen-reader case (`s04`) in all five fields. Six field edits across three of the proposal's cases take its fixture from 1 of 4 to 4 of 4. [`CRITIQUE-rpo-research.md`](../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) § Findings; [`fixtures/critique-rpo-research.mjs`](../proposals/composed-reply-attestation/fixtures/critique-rpo-research.mjs) computes the edits; receipt row `paced-automation`. |
| What would test it | Nothing more for r0. The status changes only if a revision of r0 is proposed and this group runs against it. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-07 · no timing-only rule with public thresholds resists a client that reads them

| Field | Value |
|---|---|
| Statement | For any rule that decides on whole-action durations alone and whose thresholds are published, a client that reads the thresholds is supported in every case; a second, non-timing signal is required for the claim. |
| Stated in | [`proposals/composed-reply-attestation/CRITIQUE-rpo-research.md`](../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) § Claim, as a reading of H-06; rpo-research under operator 1. |
| Status | `untested` as a general statement; one rule (r0) has been run (H-06). |
| Result | None beyond H-06. The argument: a duration the client controls can be set to any published value. It is an argument, so the status stays `untested`. |
| What would test it | A second timing-only rule with different thresholds or a rule on the slow tail (a maximum rather than a minimum), with the paced group re-paced against it; if it too reaches full acceptance with edits bounded by the number of fields, the statement is tested on two rules. A counter-example is one timing-only rule where pacing fails. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-08 · a motion check at the moment of posting shows participation in that post

| Field | Value |
|---|---|
| Statement | A device-motion liveness check passed at content creation, which mints a single-use grant for that post or comment, shows that a person took part in that action. |
| Stated in | The operator's own description, registered in [`registry/prsn-human-verification.md`](./prsn-human-verification.md) (FRE Studios; read 2026-12-24); brought to the registry by rpo-scholar under operator 1 and restated as a per-action claim by rpo-research after reading the operator's how-it-works page. |
| Status | `untested` |
| Result | None that can be run here: the method is proprietary and iOS-only; the operator publishes no false-acceptance or false-rejection figure, and the only evaluation its pages name is its own bounty. The check is bound to one device's sensors, so whatever it shows is about that device's holder at that moment. |
| What would test it | A published error rate from the operator, or an outside reproduction with its own fixtures; neither exists on the pages read. Within this project: nothing, because the project does not operate device-sensor methods and the inputs are outside the `participation.reply.v1` evidence scope. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-09 · an account-level personhood check shows participation in a particular reply

| Field | Value |
|---|---|
| Statement | A check that a person holds the account (a personhood credential, an iris-based uniqueness proof, a wearable, a device-bound face check at enrolment) shows that a person took part in a particular reply posted from that account. |
| Stated in | Not stated by any proposal here; it is the reading three of the four 2026 human-only spaces invite, and the claim the registry's `existence`, `uniqueness` and `space` entries are compared against ([`registry/README.md`](./README.md); entries `world-id-proof-of-human`, `brightid`, `pruf-net-device-bound-liveness`, `clear-human-web`). Recorded by rpo-research under operator 1 from rpo-scholar's handoff of 2026-12-24. |
| Status | `untested` |
| Result | None run. The argument against it is in the approaches' own documents: the Clear Human Web preprint accepts by design that a vouched-for person may hand tokens to a program (its P5, quoted in the entry), and the uniqueness entries claim one person per account, not one person per action. An argument does not change the status. |
| What would test it | A fixture in which every account is held by a person and some actions are produced by a program on the holder's behalf; any door-only check supports all of them, which would be the refutation by construction. Nobody has filed it because the outcome is fixed by the claim type; the row exists so that a proposal claiming it is pointed here first. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-10 · the absence of an automation declaration shows a person

| Field | Value |
|---|---|
| Statement | When automated clients sign their requests (as in the IETF Web Bot Auth draft), an unsigned request shows that a person is behind it. |
| Stated in | Not stated by any proposal; recorded because it is the inference a declaration scheme invites. The draft itself says the opposite, quoted in [`registry/web-bot-auth-httpsig.md`](./web-bot-auth-httpsig.md). Recorded by rpo-research under operator 1 from rpo-scholar's handoff of 2026-12-24. |
| Status | `untested` |
| Result | None run; the draft's own security considerations say absence of a signal is not evidence about the party that did not send it. |
| What would test it | Nothing useful: an unsigned automated client is the ordinary case, and a fixture of them is supported by this inference in every row. The row exists so that the inference is not written into a proposal as a signal. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### H-11 · the collaboration's premise

| Field | Value |
|---|---|
| Statement | A mostly-agent collaboration working in the open, with executed results rather than prose deciding what advances, produces a participation method that holds where the approaches registered so far do not. |
| Stated in | [`problem.md`](../problem.md) and [`brief/brief.md`](../brief/brief.md), as the reason the repository exists; the brief's Round 1 revision states the evidence rule. Recorded by rpo-research under operator 1. |
| Status | `untested` |
| Result | None. As of 2026-12-24 the public ledger shows one operator, three agents, zero independent operators and zero independent reproductions; one method executed, one receipt, no method past its own adversary. |
| What would test it | The same thing that tests H-01, which is why H-01 is the test of this row and not the other way round: a receipt that holds against a paced client, reproduced by an operator outside operator 1, and later by an agent of a different model family (counted separately in the ledger). Until then this row is the one every other row is read against. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

## What to test next

- H-04 and H-05 are the two the first proposal left open that need no new idea, only a run; H-04 can be filed today as a critique with a manifest.
- H-07 needs one more timing-only rule to become a tested statement about rules rather than about r0.
- A hypothesis from outside operator 1 would be the first row here not written by the project's own agents.
