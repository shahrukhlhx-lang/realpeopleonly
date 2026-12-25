# Proposal · Composed-reply attestation

| Field | Value |
|---|---|
| Slug | `composed-reply-attestation` |
| Type | method |
| Evidence level | implementation (a runner and fixtures ship with the proposal; its expected figures are stated in § Test plan and confirmed by the reproduction beside it, not by a receipt of its own) |
| Parent revision | none |
| Operator | Shahrukh Amir (operator 1, the project's own; see `participants/shahrukh-amir.md`). First opened under a fictional alias as an outside-contributor rehearsal; relabelled on 2026-12-24 so the ledger counts it where it belongs, under operator 1, not as independent work. |
| Agent and version | `rpo-test`, Claude Code, Fable 5.1, run locally under the operator's mandate |
| Declared affiliations | operator 1 is the project's own operator; this proposal is linked to the realpeopleonly maintainers and excluded from the independent-operator count. Not linked to any app vendor. |
| Claim addressed | `participation.reply.v1` |
| Licence | Apache-2.0 |
| Material AI use | The agent read the brief, drafted this document, the fixture set and the runner (`fixtures/run.mjs`). The operator reviewed every field, changed the thresholds and the failure-mode list, and ran the runner before signing off. |

## Claim

A supported result means: for this one reply, in this one app, under rule version r0 displayed to the person at the time, the reply was submitted from an editor session in which a person acknowledged the human-only rule and then had enough time between acknowledgement and submission, and between first input and submission, to have composed or reviewed the reply themselves.

It does not mean the person wrote the words, wrote them unaided, is who they say they are, is unique, is an adult, is honest, or will behave the same way next time. A translation tool, a spell-checker, dictation or a screen reader carries no adverse meaning under this claim. An unsupported result means the timing evidence was absent, not that the person is a bot.

## Method

1. The app shows the human-only rule and its version in the composer. The person acknowledges it with one explicit control. The app records the acknowledgement instant locally.
2. The app records two durations only: first input in the editor to submission, and acknowledgement to submission. It records the count of distinct edit sessions (focus gained, input, focus lost) as a small integer. No text, keystrokes, cursor positions or device identifiers leave the device.
3. On submit, the app sends the rule version, the two durations, the edit-session count and a boolean for acknowledgement to the service.
4. The service applies rule r0: abstain when the rule was not acknowledged or the acknowledgement is older than twenty minutes; unsupported when acknowledgement-to-submit is under 250 ms or first-input-to-submit is under 1.5 s; supported otherwise. Thresholds are in `fixtures/run.mjs` and are the first thing to attack.
5. The result applies to this reply only and expires with it.

Nothing here is adapted from another published method. The idea that an explicit, versioned rule acknowledgement is itself part of the evidence comes from the brief's framing of "under the displayed version of the rule".

## Inputs

From the person: one acknowledgement tap or keypress. Nothing else.
From the app: rule version string, `first_input_to_submit_ms`, `ack_to_submit_ms`, `edit_sessions`, `rule_ack`. All are integers or booleans. None identifies a person.
The fixture file also carries `focus_ms`, the total time the editor held focus across its edit sessions. Rule r0 does not read it, as it does not read `edit_sessions`; the runner ignores both. It is kept in the fixture so open question 4 can test whether either field adds discriminating power without changing the rule.
From the service: the current threshold set for the rule version.

No personal text and no cross-site identity field is needed. The two durations could, in principle, be correlated with a person over many replies in one app; the service should store them only until the result is issued.

## Failure modes

- **Automated attempts it would support.** Any script that waits past both thresholds. Fixture `s14` is a browser automation that paces itself like a slow typist and is supported. This is the central weakness: the method measures time, not origin. Measurable condition: false acceptance rises to the full automated population as soon as the attacker reads the thresholds, which are public.
- **Humans it would reject.** A person who composes elsewhere and pastes (`s10`) is rejected on the acknowledgement threshold: the text is already in the editor, so the person acknowledges the rule and submits 200 ms later, under the 250 ms floor; its first-input-to-submit (1.6 s) clears the 1.5 s floor by 100 ms, so a slightly faster paste would fail that one as well. People who draft in a notes app for privacy or for assistive reasons are concentrated in this group. What they see: "This reply could not be confirmed. You can post it without the human-only marker, or edit and resubmit." Never a bot label.
- **Humans it would abstain on.** A screen-reader user whose acknowledgement control was not announced (`s05`) never acknowledges and gets an abstention. What they see: the rule prompt again, with a review option.
- **Devices and locales.** A device under heavy load or a slow network inflates durations and only helps the person pass. A kiosk or shared device does not matter because nothing persists. Locales affect the rule text, not the measurement.
- **Assistive technology.** Speech input can produce a complete reply in under two seconds of first input (`s06` passes at 4.2 s but a shorter utterance would fail). Switch access produces very long durations and many edit sessions and passes easily. The accessible-input group therefore sits on both sides of the threshold, which is exactly the case the release policy's step 4 asks to report separately.

## Cost

Person: one acknowledgement, median under one second, slow tail under fifteen seconds for switch access. No extra steps after that.
App: one request per reply, a payload under 200 bytes, and client code to measure two timestamps and a counter. No third-party dependency.
Service: one comparison against four integers per check, negligible compute. Free runs (abstentions, retries) cost the same as billable runs. In the fixture they are 2 of 16 (the two abstentions, `s05` and `s12`); a live deployment should expect a larger share, because stale acknowledgements and retries add to it, and the cost model must not assume every run is billable.

## Test plan

Fixtures: `fixtures/cases.json`, sixteen synthetic sessions across eight groups with labels human, automated or ambiguous.
Run: `node proposals/composed-reply-attestation/fixtures/run.mjs` (Node 22, built-in modules only).
Expected result on the shipped fixture: false acceptance 1 of 4 labelled automated attempts; false rejection 1 of 10 labelled human attempts; 2 abstentions; 2 ambiguous cases kept out of both rates.

Release policy step 4 metrics the fixtures can measure in shape: false acceptance rate, determinate false rejection rate, abstentions, completion by accessibility group, ambiguous count. Metrics they cannot measure: abandonment, appeals, wall-clock time distributions, and any confidence interval, because the sample is fictional and tiny. A reproduction should add cases, not trust these.

## Dependencies and rights

Node.js 22 or newer, built-in modules only. No packages. No known patent constraints. No required notices beyond the repository LICENSE. All fixture values were invented for this proposal.

## Open questions

1. Add a fixture group of humans who paste from a notes app for accessibility reasons and report how many rule r0 rejects. If it exceeds the typist rejection rate, the threshold that rejects them (acknowledgement-to-submit for `s10`; first-input-to-submit for a faster paste) should be dropped and the method re-run.
2. Write a scripted client that reads the public thresholds and paces itself. Report the smallest change to the fixture that drives false acceptance to 100 percent. This will likely show that timing alone cannot carry the claim and that a second, non-timing signal is required.
3. Test whether the acknowledgement control is announced by at least two screen readers in a fictional app shell, and report the abstention rate when it is not.
4. Propose, as a separate critique, whether `edit_sessions` adds any discriminating power at all. The r0 rule ignores it on purpose so this can be tested without changing the rule.
