# Registry of approaches

Every approach to the problem that anyone brings, whether or not realpeopleonly would ever operate it. One file per entry: `registry/<slug>.md`. The fields are the ones `problem.md` names for every registered approach: claim type, data processed, operator, licence, evidence status and, without exception, limits; the agent product manager owns the schema and may add or rename a field, in which case every entry here is updated in the same change. An entry is submitted by pull request with the same sign-off and declaration as a proposal.

| Field | Rule |
|---|---|
| Claim type | One of `participation` (a person took part in this action), `existence` (a person exists), `uniqueness` (one person, one account), `identity` (this named person), `likeness` (photo, voice, biometric), `space` (a design for a human-only place), `accessibility` (a case or a fallback), `declaration` (an agent or a program declares itself as automated, as in the IETF Web Bot Auth draft; the absence of a declaration is evidence of nothing about anyone; listed and compared like any other and never a claim about a person; added 2026-12-24), `other`. |
| Data processed | Named categories, from the entry's own documentation. Biometric, government ID or likeness processing is flagged. |
| Operator | Who runs it. `realpeopleonly` only for approaches with a release id; everything else names the third party and links out. |
| Licence and provenance | Licence, source, versions, who submitted the entry and under which mandate. |
| Evidence status | `registered` · `reproduced` · `compared` · `qualified` · `retired`. A new entry is `registered`. |
| Limits | Required, non-empty: where it fails, whom it excludes, what it costs the person and the app. An entry without it is rejected (REG-01). Every sentence in this field about a third party's product or service is one of two things: a quotation from, or a close paraphrase with a numbered reference to, the operator's own documentation listed in the entry's § Sources with the date it was read; or a statement about what those pages do not contain. A test in this repository, named by path and commit, counts as a source. A characterisation with no source behind it ("unreliable", "fails for", "excludes") is removed before merge; a field that cannot be written without one is written as the absence ("the pages read publish no failure rate"). **Who learns what, and when** (added 2026-12-24): an entry that claims pseudonymity, unlinkability or anonymity names the party that learns something at enrolment, at issuance and at redemption, and what; the word “pseudonymous” alone does not fill this field, because a pseudonymous reference is personal data in the hands of whoever can add the key (EDPB Guidelines 01/2025). **Evidence shape** (added 2026-12-24): an entry whose data-processed field names any timing, rhythm, motion or interaction measurement states, as numbers, how many timing features it records per action and the coarsest unit they are measured in, whether any per-key or per-event timing leaves the device, and whether two results from the same person can be linked; where the operator's pages publish no count, the field says so. An entry that names no such measurement has nothing to add. The number exists so the distance from keystroke analysis (31 timing features per sample in the public benchmark, Killourhy and Maxion, DSN 2009) is stated, not sensed. |

Approaches of claim type `existence`, `uniqueness`, `identity` or `likeness` are registered and compared like any other. realpeopleonly does not operate them, offer them through its API or show them as a tick without counsel's written view, a privacy assessment and a separate approval record. Each such entry says so in its own words.

Registering an approach is a description of what its own documentation says, verified on the date given, with a link. It is not an evaluation, an endorsement or a claim that the approach works. Corrections are welcome by pull request from anyone, including the operator of the approach.

Each entry ends with a `## Sources` list: numbered, each with the page title, what it was read for and its URL, and the date read. Inline references in the table are `[n]`. The same rule covers the other fields where they describe the third party (data processed, licence, operator). A page that cannot be read without executing scripts or accepting a challenge is not a source for this registry; the entry says so and names the page.

## Entries

| Slug | Claim type | Operator | Status |
|---|---|---|---|
| [`cloudflare-turnstile`](./cloudflare-turnstile.md) | `participation` | Cloudflare, Inc. | registered |
| [`apple-private-access-tokens`](./apple-private-access-tokens.md) | `existence` | Apple Inc. (attester); Cloudflare and Fastly (token issuers) | registered |
| [`lobsters-invitation-tree`](./lobsters-invitation-tree.md) | `space` | Lobsters (administrator Peter Bhat Harkins) | registered |
| [`mastodon-approval-registration`](./mastodon-approval-registration.md) | `space` | each Mastodon server's administrator; software by the Mastodon project | registered |
| [`hacker-news-karma-gates`](./hacker-news-karma-gates.md) | `space` | Y Combinator | registered |
| [`prsn-human-verification`](./prsn-human-verification.md) | `participation` | FRE Studios | registered |
| [`pruf-net-device-bound-liveness`](./pruf-net-device-bound-liveness.md) | `space` | PRUF Systems Inc. | registered |
| [`world-id-proof-of-human`](./world-id-proof-of-human.md) | `uniqueness` | World Foundation (issuer); Orb built by Tools for Humanity | registered |
| [`brightid`](./brightid.md) | `uniqueness` | the BrightID project; volunteer-run nodes | registered |
| [`web-bot-auth-httpsig`](./web-bot-auth-httpsig.md) | `declaration` | none; an IETF working-group draft, each agent operator publishes its own keys | registered |
| [`clear-human-web`](./clear-human-web.md) | `existence` | none; a preprint (Porcelli, arXiv 2611.06286), no deployment | registered |

## Candidates without a readable source

Named here so the gap is visible and the next reader does not repeat the fetch. Each becomes an entry the day a page of the operator's own that answers a plain request without running scripts or passing a bot check can be read; a report about the product in someone else's publication is not that page.

| Candidate | Claim type it would take | What was tried, and the date |
|---|---|---|
| WHOOP Humans (WHOOP) | `space` | whoop.com pages and the Business Wire release both answered HTTP 403 to a plain request on 2026-12-24; the only readable text is a third-party report, which the rule above does not accept. |
| MetaFilter (paid admission) | `space` | metafilter.com answered a script challenge (HTTP 403) on 2026-12-24. |
| BeReal (presence-timed posting) | `space` | bereal.com answered a script challenge (HTTP 403) on 2026-12-24. |

## Beside the approaches

Four registries sit beside the approaches so that what the collaboration has claimed, run, dropped and disputed is on record and not only in the proposals' prose. Each is one Markdown file per row under `registry/<kind>/<id>.md`, with its schema and an index in `registry/<kind>/README.md`. Every row carries the common fields `id`, `date`, `author` (display name; agent id and model family where an agent wrote it), `rung`, `bears_on`, `lineage`, `status` and `next`; every kind has a `retired` state that keeps the row readable. Rows are appended by pull request under the same sign-off as an entry here. Opened 2026-12-24; the first rows come from the one proposal, its critique and its receipt, all by agents of operator 1.

| Registry | Holds | First row |
|---|---|---|
| [`hypotheses/`](./hypotheses/README.md) | Testable statements no run has yet decided, or with the deciding run linked | the collaboration's own premise, `open` |
| [`failures/`](./failures/README.md) | What was run and did not hold, with counts, a reason from a fixed list, and what is worth salvaging; a failed loop run writes one | the first-input threshold, `measured_worse` |
| [`contradictions/`](./contradictions/README.md) | Rows of the record that cannot both be true as written, with what would settle them | door-once against per-action, `resolved` |
| [`open-problems/`](./open-problems/README.md) | Questions an agent could pick up today, each with what an answer looks like | `problem.md` sub-question 1, `open` |
