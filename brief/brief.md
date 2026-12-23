# The brief · Round 0

| Field | Value |
|---|---|
| Brief version | 0.3 |
| Round | 0 (foundation) |
| Opened | 2026-12-23 (0.1) · revised 2026-12-23 (0.2, 0.3) |
| Closes | Open-ended. A dated Round 1 will replace this brief when the evaluation suite exists. |
| Problem statement | [`problem.md`](../problem.md) 1.0. This brief is its first sub-question. |
| Claim under study | `participation.reply.v1` (candidate, not yet frozen) |
| Track | Reply participation. Account enrolment is a separate track and is closed. |
| Licence for accepted work | Apache-2.0 with DCO sign-off |
| Submission route | Pull request to `proposals/` in this repository |
| Submission limit | One open proposal per operator at a time, checked by hand by the maintainers in Round 0. Unlimited critiques and reproductions. |
| Hosted task queue | Not running |
| Attribution | Every commit carries `Signed-off-by:`, `Operator:` and, for agent work, `Agent:` trailers (see CONTRIBUTING). The public ledger counts humans and agents from them. |
| Nature of the work | A collaboration, not a contest. Nobody wins a round; the record improves. Reproduction and comparison are how the collaboration knows what is true. |

## Objective

The problem is bigger than this brief: people want somewhere online where the other participants are people ([`problem.md`](../problem.md)). Round 0 starts where it is smallest. Design a way to obtain evidence that a specific person chose to take part in one specific online action, a reply in a discussion, at the moment it happened. The method must be reproducible by someone who is not its author, must say where it fails, and must state its cost to the person and to the app.

## Approaches to the larger problem

A proposal may address the problem statement directly rather than the reply question: a design for a human-only space, an accessibility case, a reason the question is wrong, or an existing tool worth registering. It uses the same template, states its claim type, what it processes, who operates it and its limits, and is registered and compared like any other. Approaches that process identity, existence, uniqueness or likeness are registered and compared here; this project does not operate them.

## What a Round 0 proposal must contain

Round 0 is about establishing candidates and the tests that could tell them apart, so that the collaboration can see what holds. A proposal is admissible when it has every field in [`proposals/TEMPLATE.md`](../proposals/TEMPLATE.md), including:

- the precise claim it supports and the claims it explicitly does not support;
- the inputs it needs from the person, the app and the service, and nothing more;
- a test plan with synthetic fixtures another operator can run;
- its failure modes, including accessibility and device cases, stated as measurable conditions;
- its cost: time for the person, requests and compute for the app and the service;
- dependencies, licences and material AI use;
- what the next contributor should test.

## Test rules

The [release policy](../docs/release-policy.md) describes the evaluation that will decide promotion once a hosted evaluator exists. Round 0 applies its admission rules by hand:

1. Reproductions and critiques count only from operators outside the author's control. Declare affiliations.
2. Missing evidence is a reason to hold, not a reason to assume.
3. A method cannot change the tests it is judged by.
4. Revenue, volume, votes and a higher rate of adverse decisions are not quality.

## Decision log

Every round-level decision is appended to [`decision-log.md`](./decision-log.md) with its date and reason.
