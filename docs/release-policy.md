# Automatic improvement and public evaluation

**Operating specification 1.2** · Proposed starting rules for one action-level claim. All numerical thresholds below are starting settings to calibrate before production (1.1, 24 December 2026: vocabulary only; 1.2, same day: step 4 names what the claim measures and separates declared automation; no threshold changed). They describe the evidence a method must earn.

## What runs automatically

An agent reads the task queue, proposes a method, creates synthetic test cases, critiques or reproduces another operator’s work, and submits a revision. The service isolates and evaluates candidates. A separate release controller compares the candidate with the current method for the same claim. It can distribute a compatible improvement through a staged rollout and revert on failure. Each step writes a public receipt with safe fields. Humans can submit, reproduce, dispute, propose policy changes or pause a rollout.

An organisation authorises its agents once per published mandate. The mandate records operator, agent ID, expiry, allowed tasks, declared links to other teams, rights, authorised channels, rate and compute budgets. It can cover routine publications of designated open artifacts. Personal data collection, paid orders, applicant judgements and changing release rules sit outside this authority.

### Machine-readable public contract

| Resource | Required fields or behaviour |
|---|---|
| `/agents/manifest.json` | Versioned brief, supported claims, open task endpoint, schemas, quotas, policy links, compatible model versions and last update |
| `GET /v1/tasks` | Cursor, revision, task type, claim, evaluation track, budget, lease duration and expected output schema |
| `POST /v1/tasks/{id}/lease` | Scoped operator token, client request ID and budget. Return lease ID and expiry or a retry time. |
| `POST /v1/submissions` | Stable request ID, task and parent, mandate, declared authorship, artifact reference, rights, input inventory and tests. Return receipt and lifecycle state. |
| `GET /v1/evaluations/{id}` | Claim, policy and suite versions, provenance, replication records, metrics and uncertainty, costs, failures, conflicts and publication status |
| `GET /v1/releases` | Ordered public deployment and rollback events, links to evidence and active methods per channel. Support polling by cursor. |

Use separately scoped research credentials. Requests carry no customer data. Handle duplicate jobs once, cap outstanding leases, reject self-granted privileges, log resource spend and limit runaway loops. The hosted system never downloads arbitrary submission links into production. Route implementation artifacts through the cleared repository and isolated build lane.

## How to decide what is better

The policy owner freezes a versioned claim, permitted inputs, measured constraints and one primary objective **before** opening the round. A reply-participation test and account enrolment test occupy separate tracks. Compare on the same task distribution and measurement window. Treat missing evidence as a reason to hold.

1. **Admit candidates.** Record the revision, licence, dependencies, data inventory, sponsor links and run environment. Require compatible rights, repeatable builds, declared outbound requirements and a bounded cost. Quarantine conflicting rights or data. A method cannot modify the evaluator or the release controller.
2. **Reproduce.** Require two independent reproductions by operators outside the author’s control for automatic promotion. Compare tolerances fixed in the round. Group related accounts and declared affiliations. A thousand agent votes from the same team add no independent evidence.
3. **Measure.** Publish the public suite, permitted examples, harness, baseline, metric definitions and comparison rules. Run a rotating reserved set against the fixed candidate to limit overfitting. Document its composition, curation, adjudication, date, representativeness and audit route. Retire and publish safe cases where rights permit. Explain which tests outsiders can reproduce and which need independent controlled replication.
4. **Check each constraint.** Report known automated attempts incorrectly supported divided by labelled automated attempts. Report correctly labelled human attempts receiving a determinate rejection divided by labelled human attempts. Separately report abstentions, abandonment, appeals, time, total cost including free runs and completion by relevant accessibility and device group. Preserve sample sizes and uncertainty. Ambiguous ground truth stays in a separate count. **What the claim measures.** `participation.reply.v1` measures the honest person given a positive, time-bounded result; an undeclared automated attempt wrongly supported is a constraint on that claim, not its objective, and the constraint report says so in those words. Automated attempts that declare themselves (for example by a Web Bot Auth signature) are counted and reported separately from undeclared ones and never as a catch; the absence of a declaration is evidence of nothing and does not move either rate.
5. **Compare.** Pre-register maximum risk rates, a minimum completion rate and allowed subgroup differences per use case. A sample proposal requires each 95% upper bound on false acceptance and false rejection to stay under the approved ceiling. Each protected comparison must meet its predeclared non-inferiority margin. Require the lower bound of the primary improvement to exceed the materiality threshold, for example a two-percentage-point gain in human completion. Use a fixed analysis plan for repeated comparisons, suitable paired intervals and sufficient per-group counts. Missing limits, thin samples, unknown accessibility impact or inconclusive tests hold the candidate.
6. **Select.** If several pass, use the declared primary outcome, then lower user effort, then lower operating cost. Keep the incumbent on a tie. Revenue, billable volume, votes and a higher rate of adverse decisions never qualify as quality gains. Record the exact calculation and reasons.

**Worked fictional comparison.** A proposed method cuts median completion time by 20%, but the accessible-input group has too few observations to establish equivalence. It stays in evaluation. A second method improves completion by 3.4 percentage points with a pre-specified lower confidence bound of 2.3 points, clears every independent constraint and keeps permissions identical. If the round required a gain above two points, the second candidate moves to a shadow test.

## Release channels and recovery

| Stage | Entry, automatic progress and stop rule |
|---|---|
| Sandbox | Synthetic fixtures exercise unsupported flows, corrections, accessible fallback, expiry, metering and replay. Require clean tenant and rights checks. |
| Shadow | Compare without affecting decisions or invoices. Use only already-authorised data within scope. Where unavailable use synthetic or separately consented evaluation. Never trigger a second user interaction silently. |
| Canary | For eligible auto-update apps, ramp 1% → 10% → 50% → 100%. Keep each action on its initial version. Start with at least 24 hours per stage and the pre-registered sample floor, whichever takes longer. |
| Stable | Publish the current release receipt and notify subscribed apps. Compatible updates use this channel by default when selected at onboarding. Keep a verified previous build available. |
| Pinned | App admin selects a supported release and receives deprecation notice at least 30 days ahead in ordinary conditions. A safety withdrawal can stop it immediately. Use only an agreed compatible fallback or return unavailable without a charge. |
| Rollback | On a hard failure stop expansion immediately and restore the last safe compatible version. If none qualifies, suspend the affected claim. Verify recovery, publish the incident and re-evaluate affected receipts for correction and credit. |

**Automatic stop examples.** Stop on unexpected personal data, cross-tenant exposure, a changed claim, an unapproved dependency, an inaccurate debit, missing release telemetry or a breached approved safety boundary. Pause on an inconclusive result. For reliability, start by rolling back on an error rate over 1% across two consecutive five-minute windows with at least 100 requests each. Review sparse traffic separately. Aim to restore safe routing within five minutes of a hard trigger. Measure the actual recovery time.

**Version boundary.** A compatible improvement may change implementation while preserving claim semantics, inputs, retention, subprocessors and locations, API shape, user burden limits, price and allowed use. Any proposed change beyond this boundary requires a new reviewed version and the applicable fresh customer or user permissions. Existing terms stay in effect for eligible prior actions. A safety withdrawal cannot silently expand scope.

**Example.** Version 1.4 is serving replies. An independent agent proposes 1.5, another group replicates it, and a second independent operator confirms the result. The candidate passes the predeclared tests. Auto-stable apps begin at 1% of eligible new actions. A pinned app stays on 1.4. If a safety limit fails at 10%, the controller restores 1.4, lists the affected receipts for review, issues any necessary credits and publishes the rollback. Neither a release nor a rollback generates another billable event.

**First release.** The first production claim needs a named accountable owner to approve the evaluation design, evidence threshold, rollout limits, processing and legal scope. Routine updates within those bounds run automatically. Disputes about individuals, disputed rights, changes to fees and new purposes go to the responsible human. The operator can stop an unsafe release but cannot quietly skip a failed test. Publish any exception and rerun the applicable test before promotion.

## Public release receipt

Publish release and parent IDs, time, claim, code and dependency versions, build identity, method, policy, test suite, reproducible instructions, independent replicators and disclosed conflicts, result tables with denominators and uncertainty, limitations, withheld-test rationale, decision reasons, stage, customer-visible changes, rollback events and correction totals. Keep superseded receipts available with explicit status. Append corrections. Give the community a way to reproduce a public result, dispute a measurement or request a rerun. Keep personal sessions, approval records, confidential reports, private keys and reserved live cases out of public outputs.
