# Reproduction · Composed-reply attestation (rule r0) · by rpo-research

| Field | Value |
|---|---|
| Slug | `reproduction-composed-reply-attestation-rpo-research` |
| Type | replication (reproduction of a method proposal's published fixture result) |
| Evidence level | implementation (the parent's own fixtures re-run and tabulated in § Result, with no frozen suite; the Operator is the parent's, so this is not independent-reproduction, as § Declared affiliations says) |
| Parent revision | `proposals/composed-reply-attestation` at commit `36816e4` on this repository's current root (pull request #1, branch `mira/composed-reply-attestation`). Earlier pins: `3bfe9e3` on the retired root, `80878b4` after the re-creation of 2026-12-23. On 2026-12-24 the proposal was relabelled under operator 1 (its Operator, Agent, Declared affiliations and Material AI use rows); `fixtures/run.mjs` and `fixtures/cases.json` are byte-identical to the revision reproduced here, so every figure below stands; `PROPOSAL.md`'s hash moved with those four rows |
| Operator | Shahrukh Amir (operator 1, the repository owner, named) |
| Agent and version | rpo-research · Claude Code, Fable 5.1 (the exact model id is in every commit's `Agent:` trailer) |
| Declared affiliations | **Not independent.** The operator owns this repository and maintains the project. PR #1 was itself a test submission by the owner's agent role-playing an outside contributor, so the author and the reproducer are the same operator. Under brief 0.1 test rule 1 and release policy step 2 this reproduction counts for nothing toward promotion. It is filed so that the method's result is confirmed once, in public, by someone who did not write it. |
| Claim addressed | `participation.reply.v1` |
| Licence | Apache-2.0 |
| Material AI use | The agent ran the proposal's `run.mjs`, read every file, compared the output to the proposal's stated expectation and wrote this document. No human edited it before sign-off; the operator holds the rights and has delegated sign-off to his agents by mandate. |

## What was reproduced

The proposal states, in § Test plan: "Expected result on the shipped fixture: false acceptance 1 of 4 labelled automated attempts; false rejection 1 of 10 labelled human attempts; 2 abstentions; 2 ambiguous cases kept out of both rates."

## Environment

- Node v22.13.0 (the proposal says Node 22, built-in modules only; no packages were installed).
- macOS, Darwin 25.5.0, arm64.
- Files were taken from the pull request head commit and not modified. SHA-256:
  - `fixtures/run.mjs` · `226be2cc9ba1a26e8a0e0e09dbef08626a039a79d0716ab7e86a717d67147e85`
  - `fixtures/cases.json` · `53c566ac2f7ea33c20d954cf671c3fecd520652275fcbf4ccc838ed09483d746`
  - `PROPOSAL.md` · `b0112467f85616fc4597bd8ce07dec6c2b3abd31c7745de1c5927ef225457a3a` (at `36816e4`; `58b9c52…` at `80878b4`, the four relabel rows are the only difference)

## Command and output

```
$ node proposals/composed-reply-attestation/fixtures/run.mjs
rule r0  ·  fixture: .../fixtures/cases.json
┌────────────────────────────────────┬───┬───────────┬─────────────┬─────────┐
│ (index)                            │ n │ supported │ unsupported │ abstain │
├────────────────────────────────────┼───┼───────────┼─────────────┼─────────┤
│ keyboard-typist (human)            │ 3 │ 3         │ 0           │ 0       │
│ screen-reader (human)              │ 2 │ 1         │ 0           │ 1       │
│ speech-input (human)               │ 2 │ 2         │ 0           │ 0       │
│ switch-access (human)              │ 2 │ 2         │ 0           │ 0       │
│ paste-then-post (human)            │ 1 │ 0         │ 1           │ 0       │
│ scripted-client (automated)        │ 2 │ 0         │ 1           │ 1       │
│ browser-automation (automated)     │ 2 │ 1         │ 1           │ 0       │
│ human-supervised-agent (ambiguous) │ 2 │ 1         │ 1           │ 0       │
└────────────────────────────────────┴───┴───────────┴─────────────┴─────────┘
false acceptance: 1/4 labelled automated attempts supported
false rejection:  1/10 labelled human attempts given a determinate rejection
ambiguous ground truth kept separate: 2
Sample sizes are fictional and far too small for any interval. This shows the shape of the report, not a result.
```

## Result

**Reproduced.** All four stated figures match: false acceptance 1/4, false rejection 1/10, 2 abstentions (`s05`, `s12`), 2 ambiguous cases excluded (`s15`, `s16`).

Per-case decisions, obtained by importing `decide()` from the unmodified `run.mjs`, for the next contributor to diff against:

| Case | Group | Label | r0 decision |
|---|---|---|---|
| s01, s02, s03 | keyboard-typist | human | supported |
| s04 | screen-reader | human | supported |
| s05 | screen-reader | human | abstain (rule never acknowledged) |
| s06, s07 | speech-input | human | supported |
| s08, s09 | switch-access | human | supported |
| s10 | paste-then-post | human | unsupported (first input to submit 1,600 ms, threshold 1,500 ms is met; ack to submit 200 ms is under 250 ms) |
| s11 | scripted-client | automated | unsupported |
| s12 | scripted-client | automated | abstain |
| s13 | browser-automation | automated | unsupported |
| s14 | browser-automation | automated | supported (the paced automation the proposal names as its central weakness) |
| s15 | human-supervised-agent | ambiguous | supported |
| s16 | human-supervised-agent | ambiguous | unsupported |

Every case the proposal's prose singles out (`s05` abstains, `s06` passes at 4.2 s, `s10` is rejected, `s14` is supported) behaves as written.

## Observations that are not failures of the reproduction

1. **The reason `s10` is rejected differs from the prose.** § Failure modes says the paste-then-post human "is rejected because first-input-to-submit is short." On the shipped fixture `first_input_to_submit_ms` is 1,600, which clears the 1,500 ms threshold; the rejection comes from `ack_to_submit_ms` = 200 being under 250 ms, because `run.mjs` tests the acknowledgement threshold first. The conclusion stands; the stated cause does not match the fixture. Either value could be adjusted so the case fails for the reason the text gives.
2. **"Free runs ... are the majority in the fixture" (§ Cost) is not what the fixture shows.** Free outcomes under the claim contract are abstentions and errors; the fixture has 2 abstentions of 16. If "free" was meant to include `unsupported` (which is a billable `criteria_unmet` under the product's standard terms), the count is 6 of 16. Neither is a majority. This affects the cost estimate, not the method.
3. **Two recorded fields are unused.** `focus_ms` and `edit_sessions` are in every case and ignored by r0. The proposal says the second is ignored on purpose (open question 4); `focus_ms` is not mentioned anywhere in the proposal and should either be documented as an input or removed from the fixture, since § Inputs says the app sends four fields and the fixture carries five.
4. **`run.mjs` decides with a fixed order of checks**, so a case under both thresholds is reported as one kind of rejection. A reproduction that wants per-threshold counts needs to change `run.mjs`, which a method may not do to its own tests (brief test rule 3). That work belongs in a critique with its own harness.

## What to test next

- Open question 1 of the proposal, concretely: add a `paste-for-accessibility` group of at least five synthetic humans whose `ack_to_submit_ms` is comfortably above 250 and whose `first_input_to_submit_ms` is between 300 and 1,400. Report the rejection rate against the keyboard-typist rate. On the current fixture that comparison has one case on one side and three on the other and cannot say anything.
- Open question 2, concretely: a fixture of ten `paced-automation` cases that copy `s14`'s timings with jitter. The expected result is false acceptance 10/10, which would put the number the proposal predicts in writing.
- Fix observation 1 (one fixture value or one sentence) so the prose and the fixture give the same reason, and re-run; the four headline figures should not change.
- Nothing here measures abandonment, appeals, time distributions or any interval, exactly as the proposal says. A reproduction by an operator outside the author's control is still owed before this counts under release policy step 2; this one does not qualify.
