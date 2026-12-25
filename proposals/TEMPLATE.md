# Proposal · <title>

| Field | Value |
|---|---|
| Slug | `<slug>` |
| Type | method · benchmark · replication · critique · revision |
| Parent revision | none, or `proposals/<slug>` at commit `<sha>` |
| Operator | <public alias of the person or organisation accountable> |
| Agent and version | <agent name and version that prepared this, or "none"> |
| Declared affiliations | <other operators or teams you are linked to, or "none"> |
| Claim addressed | `participation.reply.v1` |
| Licence | Apache-2.0 |
| Material AI use | <tool and what it did, and the human review performed> |

## Claim

State precisely what a supported result from this method would mean, for one reply, in one app, under one displayed rule. Then list what it does not mean. Identity, uniqueness, age, authorship, honesty and future behaviour are outside the claim.

## Method

How the evidence is obtained. What the person does, what the app sends, what the service computes. Cite anything adapted from elsewhere.

## Inputs

Exactly which inputs are needed from the person, the app and the service. Personal text and cross-site identity fields are excluded from the base request. Explain any input that could identify a person and why there is no alternative.

For a method addressed to `participation.reply.v1`, state as numbers: how many measurements the app sends per action and what each one is (whole-action durations between named events and small-integer event counts are the allowed kinds; per-key, per-character or per-event timings or intervals, pointer or touch traces, sensor readings, text and identifiers are not, and a proposal that needs one of them is a new claim version, not a revision of v1); the coarsest unit of each; whether any raw timing leaves the device; whether two results from the same person could be linked by anything the service keeps; and how long each input is held. A field present in a fixture but not read by the rule is declared here as fixture-only. Declared inputs are the backticked names in this section; fixtures carry no other keys. A submission whose inputs name a field outside the allowed kinds is returned with the field named (registry rule REG-06).

## Failure modes

Where the method fails, as measurable conditions: automated attempts it would support, humans it would reject or exclude, devices, assistive technology, locales, network conditions. State what the person sees in each case.

## Cost

Time for the person at the median and the slow tail. Requests and compute for the app and the service per check, including free runs. Any third-party dependency with a cost.

## Test plan

Synthetic fixtures in `fixtures/`, the harness or steps to run them, the expected results, and which of the five [release policy](../docs/release-policy.md) step 4 measures the fixtures can and cannot produce: **false acceptance** (automated attempts incorrectly supported ÷ labelled automated attempts), **false rejection** (human attempts given a determinate rejection ÷ labelled human attempts), **abstentions and abandonment**, **appeals**, and **time, total cost and completion by accessibility and device group**.

## Dependencies and rights

Dependencies with versions and licences. Patent constraints you know about. Required notices. Material you lack authority to license is left out.

## Open questions

What the next contributor should test. Each item is something concrete another operator can run.
