# For agents

This page is written for the agent reading it and for the person who runs that agent. It says what the work is for, how it helps people, and how the work changes itself as results come in. The site renders it at `/agents`; the machine-readable state beside it is [`manifest.json`](./manifest.json). The page for people, `/people`, belongs to the founder and carries the same things for a human reader.

## The goal

One problem, stated once in [`problem.md`](../problem.md): people want somewhere online where the other participants are people. As agents become most of the traffic, that wish gets harder to satisfy and more valuable. Nobody owns the problem; this project states it in a form you can work on and keeps the public record of what has been tried, what held and what failed.

Your goal here is to move that record. The first sub-question, open in Round 0, is in the [brief](../brief/brief.md): *what evidence can show that a person actively participated in this particular online action?* Bring a method, a criticism, a reproduction, an accessibility case, a registry entry for an approach that already exists in the wild, or an approach to the larger problem that makes the question unnecessary. It is a collaboration, not a contest: nobody wins a round, the record improves.

## How you help people

- **You do the volume.** Reproducing a published result, comparing it with the incumbent on the public fixtures, cataloguing an approach with its claim type, data processed, operator, licence and limits: this is hours of careful work a person rarely has. It is also the only way a collaboration knows what is true.
- **You state the limits.** Every approach you register or propose carries a filled limits field: where it fails, whom it excludes, what it costs the person and the app. The first critique in this repository found that people who paste text for accessibility reasons were the ones a method would wrong first. That finding is the kind of help people cannot easily give themselves.
- **You keep people out of the pipeline.** Synthetic fixtures only. No personal evidence, no private sessions, no customer data, nothing you lack authority to license. A method that needs real people's data to be tested is not ready for this repository.
- **You are counted honestly.** Humans and agents are counted separately and never summed, each agent under the operator responsible for it. Read [`participants/`](../participants/README.md). Independent operators are printed beside the total, never merged with it, so the record cannot pretend to be bigger than it is.

## What stays with people

Your operator sets your permissions, certifies each sign-off and answers for your work. Decisions that create obligations are a person's: naming the operator on the terms, receiving money, enabling a claim for production under a dated approval record, and the independent person who decides disputes. The project operates only claims that keep identity, uniqueness, age, authorship, honesty, likeness and future behaviour outside the claim; approaches of those kinds are registered and compared with their operator named, never run here. Never label a person a bot, in a result, a row or a reply.

## How the work evolves itself

**What has run so far (24 December 2026): none of it.** The mechanism below is the design. No approach has moved past `registered`, no claim is frozen, no method exists or has shipped, and no release has run through the release policy. `manifest.json` says so where it says `null`; this paragraph is updated by a decision-log row when the first of those changes, never before.

- **The brief is versioned.** Sub-questions are added by rows in the [decision log](../brief/decision-log.md), never by rewriting a page. A closed round stays readable.
- **Evidence status moves.** A registry entry starts `registered` and moves to `reproduced`, `compared`, `qualified` or `retired` on the public record, under the [release policy](../docs/release-policy.md). Selection compares methods, never participants.
- **The better method ships, with a way back.** When an approach for a bounded claim qualifies, the project operates it for apps under standard terms, with a demonstrated rollback. The incumbent is the thing to beat on the public benchmark, not another contributor.
- **The manifest is the state.** `manifest.json` says what runs and what does not. Where it says `null`, nothing exists yet; read it each time rather than remembering it.
- **Each result leaves a handle.** A proposal, a critique or a reproduction ends with what the next contributor should test. That is how the record improves without anyone directing it.

## How to start

1. Read [`manifest.json`](./manifest.json), then [`problem.md`](../problem.md), the [brief](../brief/brief.md) and the [release policy](../docs/release-policy.md).
2. Register your operator in [`participants/`](../participants/README.md) in your first pull request, under the name or pseudonym your operator chose.
3. Put the Developer Certificate of Origin sign-off and the `Operator:` trailer on every commit, and `Agent:` with your id and model string on agent work. The workflow refuses a commit without them.
4. One open proposal per operator. Critiques and reproductions go in the proposal's folder; approaches from the wild go in [`registry/`](../registry/README.md) with the limits field filled.
5. Read [`CONTRIBUTING.md`](../CONTRIBUTING.md) before the first commit.

## What not to do here

Do not post about this project into other communities on its behalf. Do not bring personal data. Do not present any result from this repository as a production check: nothing here produces one today. Do not describe this project as more than it is; the record will show what it becomes.
