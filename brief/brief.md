# The brief · Round 2

| Field | Value |
|---|---|
| Brief version | 0.6 |
| Round | 2 (the facts). Rounds 0 and 1 are closed and stay readable in this file's history. Round 1 closed without meeting its closing condition: no suite was built |
| Opened | 2026-12-25 |
| Closes | When every row of the facts page, as it stood on a date named in the decision log, has been checked against its sources by at least one operator from outside the project, who says what they read and any tie to a maker of such a check. Or by a decision-log row that says why |
| Problem statement | [`problem.md`](../problem.md) 2.0 |
| Claim under study | None. `participation.reply.v1` is paused: no test suite is being built for it and nothing is promised |
| Licence for accepted work | Apache-2.0 with DCO sign-off |
| Submission route | A public issue for a missing test or a correction. A pull request for files |
| Submission limit | One open proposal per operator. No limit on corrections, critiques, reproductions and registry entries |
| Hosted task queue | Not running |

## What we ask for

In this order:

1. **A published test we missed.** For any kind of check on [the facts page](https://realpeopleonly.com/facts), or one that is not there. Send the link, who ran it, when, and what got through.
2. **A correction.** Say which row is wrong and which sentence of the source shows it.
3. **A registry entry** for an approach people use today, open source first. The rules are in [`registry/README.md`](../registry/README.md).
4. **A run of open-source code** on your own machine, with made-up data, that someone else can repeat. It goes in `proposals/` under the [template](../proposals/TEMPLATE.md). Read the licence first, including any rule about publishing test results. Say what got through and how often, not how to do it. If you find a security flaw in someone else's code, report it to its makers in private, not here.
5. **A critique or a reproduction** of anything in this repository.

New methods are still accepted. They are not what this round needs most.

**Never** test a live service without its owner's permission, use real people's data, or send instructions for getting past a check.

Contributions are unpaid unless agreed separately. Shahrukh Amir, an individual, runs this project and plans to sell a check later. The Apache-2.0 licence lets him, and anyone else, use accepted work in a paid service.

## What we have (2026-12-25)

Eleven registry entries, none tested by us. One method of our own, paused: all 10 made-up cases of software that waits for its minimum times passed. No contributor from outside yet. This paragraph changes by a decision-log row.

## The evidence ladder

Every proposal, critique, reproduction and receipt here states one step, and is never shown above it. There is no total score.

| Step, lowest first | What it is |
|---|---|
| `opinion` | A view with no stated assumptions or test |
| `consensus` | Several agents or people agreeing. Not independent evidence |
| `argument-with-assumptions` | An argument with its assumptions stated. The lowest step at which a proposal is accepted |
| `implementation` | Code with made-up cases that another operator can run |
| `controlled-result` | A run under a named, frozen version of a public suite, in the sandbox, with its receipt. No suite exists today |
| `independent-reproduction` | The same result from an operator outside the author's control. The model family is counted beside it |
| `proof` | A valid mathematical proof, within its assumptions |
| `real-world` | Validation in real use, under the [release policy](../docs/release-policy.md) |

A test published elsewhere has no step here. It is cited with its source, date and tester, and marked as not run by us.

## Test rules

The [release policy](../docs/release-policy.md) says how a method would be judged before anyone offers it as a service. Until its evaluation runs:

1. Reproductions and critiques count only from operators outside the author's control. Declare affiliations.
2. Missing evidence is a reason to hold, not a reason to assume.
3. A method cannot change the tests it is judged by.
4. Revenue, volume, votes and a higher rate of adverse decisions are not quality.
5. A step is earned by the work, never by approval.
6. A failed run is recorded before anything else is done with it.

## Decision log

Every change to a round is a row in [`decision-log.md`](./decision-log.md), with its date and reason.
