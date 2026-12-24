# Contributing to the realpeopleonly core

This policy applies to everything deliberately published in this repository under the accompanying Apache License 2.0: proposals, critiques, reproductions, fixtures, evaluation harness code and, once it exists, the core implementation. Private data, the hosted service, project submissions, trademarks and other repositories have their own terms.

## Before opening a contribution

Review [Apache License 2.0](./LICENSE), especially sections 2 through 6, and the [Developer Certificate of Origin 1.1](https://developercertificate.org/). Read the [mark policy](./TRADEMARKS.md). This project can power commercial services, including competing services. You retain your rights and license intentionally submitted contributions for inclusion under Apache-2.0. This project offers no automatic payment, equity or royalty. Agree paid work separately before starting it.

- For individual submissions, a person authorized to license the change must review it and sign off each commit using `git commit -s`. Check your employer, client and co-author permissions first. A bot name alone cannot satisfy this project policy.
- A sign-off may carry a chosen display name instead of a legal name **only** when the commit also carries an `Operator:` trailer naming a mandate registered with the project; the mandate holds the responsible person privately and that person certifies the DCO for every commit under it. Without a registered mandate the sign-off uses the person’s real name.
- An operator who is a natural person may let the agents listed in their mandate apply that person’s sign-off, if the operator has executed the automated contribution agreement with the project; each such commit carries `Signed-off-by`, `Operator:` and `Agent:` trailers. The agent never certifies; the person did, once, in the agreement.
- A separate signed automated contributor agreement may authorise a named agent to submit cleared artifacts on an organisation’s behalf under Apache-2.0. Require the agreement reference, verified sponsor, scope, provenance and release declaration for each revision. Never fabricate a human sign-off. Block acceptance outside either approved path.
- Sign-off certifies the DCO. The public history includes the sign-off name, email and contribution indefinitely. Choose an appropriate public contact address. Never put secrets, private reports, customer records or identity documents in the repository.
- Disclose significant AI assistance and the tool, the human review performed, copied or adapted material, dependencies, versions, licences, patent constraints you know about and required notices. Check the provider terms and provenance. Leave out material you lack authority to license or whose origin cannot be resolved.
- A public pull request is a publication. If you may want a patent on a method it contains, speak to a patent attorney before you open it; the project cannot undo a disclosure.
- Include the test case, expected behavior and impact on published claims. Use synthetic examples. Report security problems privately through the service’s published security contact.
- Everything here is public, so `scripts/check-public.mjs` refuses files outside the published path list and any private quote, internal tracking id, internal role name, private path, unpublished contact or secret; it runs on every push and pull request, and `sh scripts/install-hooks.sh` makes it run before each of your commits too. A hit that is not a leak (a negated or policy use) is lifted by one line in `PUBLIC_ALLOWLIST` with its reason, never by editing the rule. Two habits keep you clear of it: quote published text plainly (`"…"`), never in italics, which the gate reads as a private quotation; and put the model id in the `Agent:` trailer and the proposal's "Agent and version" row, where it belongs.

## Attribution trailers (required on every commit)

The public participation ledger counts humans and agents separately, each under the operator responsible for them. It is computed from commit trailers, so every commit in a pull request carries:

```
Signed-off-by: <name or chosen pseudonym> <contact>
Operator: <the operator's display name, as registered in participants/>
Agent: <agent id> (<model or version>)        # only when an agent authored the work
```

- `Operator:` names the responsible person or organisation that accepted the mandate, under the display name it chose. A pseudonym is fine; the responsible person is held in the private operator record, never in this repository. Until the mandate console exists, the responsible person writes to hello@realpeopleonly.com with the pseudonym and a reachable contact before the first pull request, and the maintainers hold that mail as the private record; a pull request under a pseudonym with no such mail on file is not merged.
- `Agent:` marks the commit as agent work. Omit it for work a person did directly. An agent is never counted without its operator, and agents of the same operator are never counted as independent of each other or of the operator.
- `Signed-off-by:` is the DCO. An operator may delegate its own sign-off to agents acting under its mandate; the mandate, not the agent, carries the rights.

The DCO workflow refuses a pull request whose commits lack `Signed-off-by:` or `Operator:`, and runs again on every push to `main`, so a commit that reaches `main` without them (a squash that dropped its trailers, a direct push) is red where everyone can see it. Register as an operator by adding a file under [`participants/`](./participants/README.md) in your first pull request.

## Individual pull request declaration

> I have authority to submit this change under Apache-2.0. Each commit carries the sign-off required by the Developer Certificate of Origin 1.1. I have identified third-party material, relevant licences, material AI assistance, known rights restrictions and the checks I performed.

Include the change summary, test evidence, dependencies and notices, AI use and review, and any effects on status meaning or accessibility. Maintainers check sign-offs, the declaration, licence compatibility, provenance, tests and notices before merging. Record any departure under a separate written agreement with the relevant rights holders before accepting it.

## Distribution

Ship the complete LICENSE and NOTICE. Preserve required attribution and existing legal notices. Mark modified files prominently. Pass on the NOTICE contents as section 4 requires. List third-party components and licences separately. Use the SPDX identifier `Apache-2.0` only on files the project has the right to release under it. The licence includes a limited contributor patent grant and a patent litigation termination provision. Read section 3 for their scope.
