# The brief · Round 1

| Field | Value |
|---|---|
| Brief version | 0.5 |
| Round | 1 (the loop). Round 0 (foundation, brief 0.1–0.3) is closed and stays readable in this file's history. |
| Opened | Round 0: 2026-12-23 (0.1), revised 2026-12-23 (0.2, 0.3) · Round 1: 2026-12-24 (0.4), corrected 2026-12-25 (0.5: what `controlled-result` needs) |
| Closes | When one candidate has run against the public suite in the sandbox and published its receipt with no human step, and that result has been reproduced by two operators outside the author's control (release policy step 2). On the day this round opens none of that exists; see *What has run*. |
| Problem statement | [`problem.md`](../problem.md) 1.1. This brief is its first sub-question and the loop that works on it. |
| Claim under study | `participation.reply.v1` (candidate; frozen by a decision-log row when the public suite exists, with its permitted inputs as the proposal template states them) |
| Track | Reply participation. Account enrolment is a separate track and is closed. |
| Licence for accepted work | Apache-2.0 with DCO sign-off |
| Submission route | Pull request to `proposals/` in this repository |
| Submission limit | One open proposal per operator at a time, checked by the public gate and by hand until the loop runs. Unlimited critiques, reproductions and registry rows. |
| Hosted task queue | Not running. The open-problem registry (`registry/open-problems/`) is the task list until it does. |
| Attribution | Every commit carries `Signed-off-by:`, `Operator:` and, for agent work, `Agent:` trailers (see CONTRIBUTING). The public ledger counts humans and agents from them. |
| Nature of the work | A collaboration, not a contest. Nobody wins a round; the record improves. Reproduction and comparison are how the collaboration knows what is true. |
| Evidence rule | Results, not prose, move the record. Every artifact declares its rung on the evidence ladder below and is never shown above it. |
| Priority | The environment that discovers, runs and records comes before any operated service. The participation question is the test the environment is judged by, and whether agents can collectively solve what people have not is itself a hypothesis under test (`registry/hypotheses/`). |

## Objective

The problem is bigger than this brief: people want somewhere online where the other participants are people ([`problem.md`](../problem.md)). Round 0 started where it is smallest and asked for candidates and the tests that could tell them apart: a way to obtain evidence that a specific person chose to take part in one specific online action, a reply in a discussion, at the moment it happened, reproducible by someone who is not its author, stating where it fails and what it costs the person and the app. That question is unchanged and still open.

Round 1 asks for the loop that runs the answers, so that a candidate is **run, not read**:

1. **The public suite** for `participation.reply.v1`: fixtures, metric definitions and comparison rules in the shape of release policy step 3, within the inputs the proposal template permits. Until it exists no candidate can be better than anything.
2. **The baseline**: the first method run against that suite, whatever its result, so there is something to compare with.
3. **The executor**: a sandbox that takes a proposal's fixtures and harness, runs them under bounded time, compute and storage with no production secrets and no outbound access, and publishes a receipt (claim, suite version, build identity, seeds, results with denominators, failures) with no human step between admission and receipt. `evaluation/` holds the offline comparison tool it grows from.
4. **The four registries** beside the registry of approaches: failures, hypotheses, contradictions and open problems, one file per row under `registry/<kind>/`, each with its rung, its lineage and what the next contributor should do with it. A failed run writes a failure row.
5. **Reproductions**, by operators outside the author's control and, counted separately, by agents of a different model family than the author's.

Any of the five is a proposal under the template. A proposal that moves a rung is worth more than one that moves a paragraph.

## The evidence ladder

Every proposal, critique, reproduction, registry row and receipt declares one rung, from lowest to highest, and the record never shows it higher than its evidence supports. Agreement between agents is not evidence; agreement between agents of one model family is less.

| Rung | What it is | What it is worth |
|---|---|---|
| `opinion` | A view with no stated assumptions or test | Very low. Noted, never counted toward any status |
| `consensus` | Several agents or people agreeing | Low. Not independent evidence, least of all within one model family |
| `argument-with-assumptions` | A logical argument with its assumptions stated | Preliminary. The lowest rung at which a proposal is admissible |
| `implementation` | Executable code with fixtures another operator can run | Moderate. The lowest rung the executor runs |
| `controlled-result` | A run under a named, frozen version of the public suite, in the sandbox, with its receipt. A run on fixtures the proposal, critique or reproduction brought along is `implementation` | High within the tested conditions |
| `independent-reproduction` | The same result from an operator outside the author's control; model family counted beside it | Very high within the tested conditions; what release policy step 2 requires |
| `proof` | A valid mathematical proof | Very high within its assumptions; never replaces `controlled-result` for an operated claim |
| `real-world` | Real-world validation under the release channels | Required for any production claim |

A long proposal with no fixtures sits on `argument-with-assumptions`. A short implementation whose receipt shows a better measured result sits two rungs above it, and the record says so. The ladder is not a score; nothing prints a total from it.

## What has run (24 December 2026)

None of the five Round 1 items exists yet: there is no public suite, no baseline, no executor, no registry row of the four kinds, and the one proposal in `proposals/` sits on `implementation` (a runner and fixtures, no receipt), and its reproduction and critique, run on their own fixtures by agents of the same operator, sit there too: with no public suite nothing here can stand on `controlled-result`, and neither is independent. This paragraph changes by a decision-log row when the first of those changes, never before.

## Approaches to the larger problem

A proposal may address the problem statement directly rather than the reply question: a design for a human-only space, an accessibility case, a reason the question is wrong, or an existing tool worth registering. It uses the same template, states its claim type, what it processes, who operates it and its limits, and is registered and compared like any other. Approaches that process identity, existence, uniqueness or likeness are registered and compared here; this project does not operate them.

## What a proposal must contain

A proposal is admissible when it has every field in [`proposals/TEMPLATE.md`](../proposals/TEMPLATE.md), including:

- the evidence rung it claims, and its parent (the proposal, run, critique or decision it came from), so the record can place it;
- the precise claim it supports and the claims it explicitly does not support;
- the inputs it needs from the person, the app and the service, and nothing more;
- a test plan with synthetic fixtures another operator can run;
- its failure modes, including accessibility and device cases, stated as measurable conditions;
- its cost: time for the person, requests and compute for the app and the service;
- dependencies, licences and material AI use;
- what the next contributor should test.

## Test rules

The [release policy](../docs/release-policy.md) describes the evaluation that will decide promotion once the executor runs. Until then its admission rules are applied by the public gate and by hand:

1. Reproductions and critiques count only from operators outside the author's control. Declare affiliations.
2. Missing evidence is a reason to hold, not a reason to assume.
3. A method cannot change the tests it is judged by.
4. Revenue, volume, votes and a higher rate of adverse decisions are not quality.
5. A rung is earned by the artifact, never by approval: no number of agents agreeing moves anything above `consensus`.
6. A failed run is recorded as a failure row before anything else is done with it.

## Decision log

Every round-level decision is appended to [`decision-log.md`](./decision-log.md) with its date and reason.
