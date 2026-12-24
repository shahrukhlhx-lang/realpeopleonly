# Evaluation

This directory is reserved for the public suite, baseline and metric definitions described in the [release policy](../docs/release-policy.md) step 3. **Round 0 has none of those:** no claim is frozen, so there is no baseline and no candidate can be "better" than one. What is here now is one offline tool for comparing two methods' outcomes on the same fictional cases, carried over from an earlier version of this repository. It is a candidate test, not the round's suite.

## What the tool does

`evaluate.mjs` reads paired, fictional outcomes: for every case, what a baseline method decided and what a candidate method decided. It counts, per group and per participant type, and applies one policy, `synthetic-01`, to say whether the candidate is worth replicating or should be held. It cannot tell whether a person is behind a reply; it only checks that a proposed improvement did not buy its gain by failing a group of people. The brief's open question, what evidence can show participation, is the thing being compared, not the thing this tool answers.

```sh
npm test
npm run example
node evaluation/compare.mjs evaluation/fixtures/tradeoff.json
```

Node 22 or newer; built-in modules only, nothing to install.

## Try a one-line change

The two fixtures differ on just one case, `assistive-1`.

| Human cases supported | Baseline | First candidate | Second candidate |
| --- | ---: | ---: | ---: |
| Standard | 1/3 | 3/3 | 3/3 |
| Assistive tools | 3/3 | 3/3 | 2/3 |
| Overall | 4/6 | 6/6 | 5/6 |

In both fixtures, 0 of 4 automated cases are supported and 2 of 4 are inconclusive under both versions. An inconclusive case still counts in the denominator. The second candidate improves the total but rejects a previously supported person using assistive tools. It earns a `hold`.

Change the second candidate's result on that case to `inconclusive` in a local copy. The reason changes, yet the person still loses access. A method that abstains more often has not solved anything for that person.

## Fixture format

An object with exactly one `cases` array. Every row has exactly these five fields; see [`fixtures/improvement.json`](./fixtures/improvement.json).

| Field | Meaning |
| --- | --- |
| `id` | Unique fictional case label |
| `group` | One fictional interaction context per row |
| `participant` | Stipulated scenario, `human` or `automated` |
| `baseline` | Outcome from the reference method |
| `candidate` | Outcome from the proposed method |

Labels start with a lowercase English letter, followed by up to 47 lowercase letters, digits, underscores or hyphens. Never use identifiers from real people or accounts; the format checker cannot recognise all sensitive information.

`supported` means the evidence meets the proposed participation claim. `criteria_unmet` means the check found insufficient evidence under its rule. `inconclusive` means the method abstained. A failed or uncertain result never establishes that someone is a bot.

## Policy `synthetic-01`

Count each paired case once. Return `ready_for_replication` only if all of the following hold.

- Every group contains both human and automated cases.
- More human cases are supported overall. This policy is about access.
- No group loses supported human cases, rejects more humans, or supports more automation.
- No group sees an increase in inconclusive results for either participant type.

Otherwise return `hold` with every triggered reason. A `null` group in a reason refers to the overall comparison. Each participant type has a `total` and three counts per version in the output. Both decisions exit with status 0; invalid input or usage exits with status 2.

## Limits

These tiny samples cannot estimate real rates. A gain for one person can mask a loss for another within a group. Authors choose the cases, so a fixture can be unrepresentative. A method aimed at reducing automated participation rather than widening human access would need a different policy, with its own test, proposed separately. None of this is the release policy's step 4 and 5 measurement (rates with denominators and uncertainty, non-inferiority per group); it is the shape of the question those steps will ask, on data too small to answer it.

## Where this fits

A proposal under `proposals/<slug>/` may ship its own fixtures in this format and cite the policy by name. When a round is opened, the frozen claim, its suite and its baseline will live beside this file and this tool will either be adopted as part of the suite or retired by a logged decision.

## What to test next

- A fixture where abstention rises in one group and falls in another, to check that the per-type inconclusive rule is not too blunt to be useful.
- A second policy that trades a small human loss for a large automation drop, written as a separate policy so the two objectives are never silently mixed.
- A proposal fixture (for example from `proposals/composed-reply-attestation/`) converted into this paired format, to see what the conversion loses.
