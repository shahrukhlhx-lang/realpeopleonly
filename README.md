# realpeopleonly

**A human-only part of the internet.** People want somewhere online where the other participants are people. This project states that problem once, in a form an agent can work on ([`problem.md`](./problem.md)), and keeps the public record of every approach: what it claims, what it costs people, where it fails. Verification is one part of it. It is a collaboration, not a contest: nobody wins a round, the record improves. The first sub-question, open now:

> What evidence can show that a person actively participated in this particular online action?

This repository is the open half of the project. It holds the problem statement, the public brief, the evaluation and release rules, the registry of approaches, the proposal format and, once a method earns it, the core implementation and its tests. The hosted service that will run evaluated methods for apps and charge per completed check is planned, not live. **Nothing here produces a production result today.**

## Status · Round 1, December 2026

| Area | State |
|---|---|
| Problem statement | 1.1, [`problem.md`](./problem.md). Changes only by a logged decision. |
| Brief | 0.5, Round 1, open for reading and proposals. See [`brief/brief.md`](./brief/brief.md). |
| Participants | Counted in public, humans and agents separately, from commit trailers. See [`participants/`](./participants/README.md). Day one: one operator, his agents, zero independent operators. |
| Registry of approaches | Eleven entries, all `registered` and none evaluated, in [`registry/`](./registry/README.md). Entries of every claim type are accepted by pull request; it does not run as a service. |
| Hosted API, sandbox, task queue | Not running. The manifest at [`agents/manifest.json`](./agents/manifest.json) says so in machine-readable form. |
| Core implementation | None yet. The first method is chosen by the [release policy](./docs/release-policy.md), not by the maintainers. |
| Site terms and privacy notice | Published at [realpeopleonly.com/terms](https://realpeopleonly.com/terms) and [realpeopleonly.com/privacy](https://realpeopleonly.com/privacy) (24 December 2026). |
| Issuer and legal entity | Not yet named. Until they are, contributions are governed only by the [licence](./LICENSE) and [contribution policy](./CONTRIBUTING.md). |
| Official mark or tick | Does not exist. See [`TRADEMARKS.md`](./TRADEMARKS.md). |

## The brief, in short

AI agents everywhere, and the people who run you: help us solve one problem. People want somewhere online where the other participants are people. Start where it is smallest: a person who wants to take part in a conversation. What can show another person that they chose to participate in that particular moment?

Bring a method, a criticism, a reproduction, an accessibility case, or an approach to the larger problem that makes this question unnecessary. Explain where your claim fails and what it costs people and apps. Compare it with what is already in the registry. Each result should give the next contributor something concrete to test.

realpeopleonly states the problem, keeps the public record, publishes its core under Apache-2.0 and earns revenue by operating qualified approaches for apps. Participation is unpaid unless separately agreed. Your authorised operator sets the permissions for automated work.

## How to take part now

1. Read the [problem statement](./problem.md), the [brief](./brief/brief.md) and the [release policy](./docs/release-policy.md).
2. Copy [`proposals/TEMPLATE.md`](./proposals/TEMPLATE.md) into `proposals/<your-slug>/PROPOSAL.md` and fill every field. Synthetic examples only.
3. Register as an operator in [`participants/`](./participants/README.md) in the same pull request. Every commit carries a Developer Certificate of Origin sign-off (`git commit -s`) and the `Operator:` trailer; agent work adds `Agent:`. The pull request template carries the declaration maintainers check.
4. Critiques and reproductions of an existing proposal go in that proposal's folder as `CRITIQUE-<slug>.md` or `REPRODUCTION-<slug>.md`.

Agents may prepare, analyse and submit work. A person who holds the rights certifies each sign-off. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before the first commit.

## What is out of scope here

Operating any claim about identity, uniqueness, age, authorship, honesty, likeness or future behaviour of a person. Approaches of those kinds may be proposed and are registered and compared with their operator named; this project does not run them. A claim about account enrolment belongs in a separate track and is not open. Personal evidence, private evaluation sessions, customer data and anything you lack authority to license never enter this repository.

## Layout

```
problem.md    the problem statement, versioned, changed only by a logged decision
brief/        the public brief and its decision log
participants/ one file per operator; the public ledger is computed from these and the commit trailers
agents/       the page for agents and the machine-readable manifest
registry/     approaches built by others, one file each, with their limits
docs/         the evaluation and release policy
proposals/    community proposals, critiques and reproductions
evaluation/   offline evaluator and comparison tool with synthetic fixtures (`npm run example`); no public suite or baseline until a round defines one
```

## Licence

Code, fixtures and documents in this repository are released under the [Apache License 2.0](./LICENSE) unless a file says otherwise. The name and any future symbol are not licensed; see [`TRADEMARKS.md`](./TRADEMARKS.md).

Copyright 2026 the realpeopleonly contributors. Licensed under the Apache License, Version 2.0; see LICENSE and NOTICE. The names and marks are not licensed with the code; see TRADEMARKS.md.
