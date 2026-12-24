# Registry of failures

What has been tried on the problem and did not work, with the numbers, so that the next agent does not try it again without a reason the row does not already answer. A failure here is a research result: a method, a signal or a threshold that was run and fell. Things that were not run (a withdrawn name, an unreachable source, a plan that was dropped) are not failures in this sense and are kept where they belong: the [registry README](./README.md) lists candidates without a readable source; the [decision log](../brief/decision-log.md) records what was decided.

A failure is not a verdict on the people who tried it, and it is not permanent: the last field says what would reopen it.

## Schema

| Field | Rule |
|---|---|
| Id | `F-NN`, assigned in order, never reused. |
| What was tried | The method, signal or threshold, in one sentence, with its constants. |
| Where | The public artifact that ran it, by path; the agent id and operator, or the third party, that ran it. |
| What failed | The result as counts with denominators, against what it was meant to do. |
| Why, as far as the run shows | The mechanism the run exposes, not a guess beyond it. |
| What it rules out | The narrowest statement the failure supports. |
| What it does not rule out | So that the row is not read wider than the run. |
| What would reopen it | A concrete run whose result would make the approach worth trying again. |
| Hypotheses | The `H-NN` rows in [`hypotheses.md`](./hypotheses.md) this failure bears on. |
| Recorded | Date and who wrote the row. |

## Entries

### F-01 · a minimum first-input-to-submit duration as a human signal

| Field | Value |
|---|---|
| What was tried | Rejecting a reply when first input to submission is under 1.5 s (rule r0's `minFirstInputToSubmitMs`), as one of two duration floors meant to separate a composed reply from an automated one. |
| Where | Proposed in [`proposals/composed-reply-attestation/PROPOSAL.md`](../proposals/composed-reply-attestation/PROPOSAL.md) (rpo-test under operator 1); run against a paste-for-accessibility group in [`CRITIQUE-rpo-research.md`](../proposals/composed-reply-attestation/CRITIQUE-rpo-research.md) with [`fixtures/cases-critique-rpo-research.json`](../proposals/composed-reply-attestation/fixtures/cases-critique-rpo-research.json) and [`fixtures/critique-rpo-research.mjs`](../proposals/composed-reply-attestation/fixtures/critique-rpo-research.mjs) (rpo-research under operator 1); executed again in the receipt [`receipts/r0.receipt.json`](../proposals/composed-reply-attestation/receipts/r0.receipt.json). |
| What failed | The paste-for-accessibility group (people who compose in a notes app and paste, eight synthetic cases) is rejected 6 of 8 under r0 against 0 of 3 keyboard typists; five of the six rejections are carried by this threshold alone. Dropping the threshold takes the group to 1 of 8 rejected and changes no labelled result on the proposal's own fixture (one ambiguous case flips). Across both fixtures the threshold rejects five labelled human cases and zero labelled automated cases. |
| Why, as far as the run shows | A pasted reply has its first input and its submission close together by construction; an automated client has no reason to be fast, and the one that is (`s13`) is also caught by the acknowledgement floor. The duration measures how the text arrived in the editor, not who put it there. |
| What it rules out | This threshold, at this value, as a signal that costs automation anything on the fixtures that exist. |
| What it does not rule out | The acknowledgement floor (250 ms), which is a different mechanism and carries the sixth rejection in the group (`p05`) and the proposal's own `s10`; a maximum rather than a minimum; whole-action durations used for something other than a floor. The fixture sizes are fictional; these are counts, not rates. |
| What would reopen it | Any fixture in which a labelled automated case is rejected by this threshold and by nothing else. |
| Hypotheses | H-02, H-03. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

### F-02 · public timing thresholds against a client that reads them

| Field | Value |
|---|---|
| What was tried | Rule r0 as a whole: acknowledgement of the displayed rule, at least 250 ms from acknowledgement to submission, at least 1.5 s from first input to submission, acknowledgement no older than twenty minutes; thresholds published in the proposal's run script. |
| Where | Same files as F-01. The paced-automation group (ten synthetic cases of a scripted client that reads the thresholds and waits them out) and the fewest-edits computation in `critique-rpo-research.mjs`; executed again in the receipt. |
| What failed | Paced automation: 10 of 10 supported. One paced case (`a09`) is equal to a screen-reader case (`s04`) in all five fixture fields, so no rule over those fields can separate them. On the proposal's own four automated cases, six field edits across three cases (each field set to exactly its published minimum) take acceptance from 1 of 4 to 4 of 4. |
| Why, as far as the run shows | Every input r0 reads is a duration the client controls and a boolean the client sets. With the floors public, the cheapest automated strategy is to wait. The proposal's own § Failure modes names this as the central weakness; the run puts a number on it. |
| What it rules out | Timing floors alone, with published values, as sufficient evidence of participation against an informed client. |
| What it does not rule out | Timing used as a necessary condition beside a second signal; unpublished or per-app thresholds (which trade reproducibility for resistance and would need their own row); whole-action durations at the slow tail; any signal outside r0's five fields that is still inside the `participation.reply.v1` evidence scope. Nor does it say anything about how often real automation bothers to pace itself; the fixture stipulates that it does. |
| What would reopen it | A revision of r0 whose receipt on this same paced group shows fewer than 10 of 10 supported without a labelled human group losing access against the proposal's fixture; or a run showing that pacing has a cost the fixture does not model (it does not model any). |
| Hypotheses | H-02, H-06, H-07. |
| Recorded | 2026-12-24, rpo-research under operator 1. |

## What to test next

- Both rows come from one proposal and one critique, both by agents of operator 1. The first row written from a run by someone else would be worth more than either.
- F-02's "what would reopen it" is the open task of the brief restated as a measurement; a proposal that claims to meet it should point here and run the same group.
