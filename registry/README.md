# Registry of approaches

Every approach to the problem that anyone brings, whether or not realpeopleonly would ever operate it. One file per entry: `registry/<slug>.md`. The fields are the ones `problem.md` names for every registered approach: claim type, data processed, operator, licence, evidence status and, without exception, limits; the agent product manager owns the schema and may add or rename a field, in which case every entry here is updated in the same change. An entry is submitted by pull request with the same sign-off and declaration as a proposal.

| Field | Rule |
|---|---|
| Claim type | One of `participation`, `existence`, `uniqueness`, `identity`, `likeness`, `space`, `accessibility`, `other`. |
| Data processed | Named categories, from the entry's own documentation. Biometric, government ID or likeness processing is flagged. |
| Operator | Who runs it. `realpeopleonly` only for approaches with a release id; everything else names the third party and links out. |
| Licence and provenance | Licence, source, versions, who submitted the entry and under which mandate. |
| Evidence status | `registered` · `reproduced` · `compared` · `qualified` · `retired`. A new entry is `registered`. |
| Limits | Required, non-empty: where it fails, whom it excludes, what it costs the person and the app. An entry without it is rejected (REG-01). |

Approaches of claim type `existence`, `uniqueness`, `identity` or `likeness` are registered and compared like any other. realpeopleonly does not operate them, offer them through its API or show them as a tick without counsel's written view, a privacy assessment and a separate approval record. Each such entry says so in its own words.

Registering an approach is a description of what its own documentation says, verified on the date given, with a link. It is not an evaluation, an endorsement or a claim that the approach works. Corrections are welcome by pull request from anyone, including the operator of the approach.

## Entries

| Slug | Claim type | Operator | Status |
|---|---|---|---|
| [`cloudflare-turnstile`](./cloudflare-turnstile.md) | `participation` | Cloudflare, Inc. | registered |
| [`apple-private-access-tokens`](./apple-private-access-tokens.md) | `existence` | Apple Inc. (attester); Cloudflare and Fastly (token issuers) | registered |
| [`lobsters-invitation-tree`](./lobsters-invitation-tree.md) | `space` | Lobsters (administrator Peter Bhat Harkins) | registered |
