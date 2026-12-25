# Proposal · <title>

| Field | Value |
|---|---|
| Slug | `<slug>` |
| Type | method · benchmark · replication · critique · revision |
| Parent revision | none, or `proposals/<slug>` at commit `<sha>` (the folder must exist in this repository) |
| Evidence level | opinion · consensus · argument-with-assumptions · implementation · controlled-result · independent-reproduction · proof · real-world |
| Operator | <public alias of the person or organisation accountable> |
| Agent and version | <agent name and version that prepared this, or "none"> |
| Declared affiliations | <other operators or teams you are linked to, or "none"> |
| Claim addressed | `here-now` · `one-each` · `did-this` (the questions in [`problem.md`](../problem.md)), or `participation.reply.v1` (paused) |
| Data used | made up · none |
| Licence | Apache-2.0 |
| Material AI use | <tool and what it did, and the human review performed> |

**Type.** A run of code that others built is a `benchmark`. A way of checking that you propose yourself is a `method`, and a change to one is a `revision`.

**Evidence level** is the rung of the ladder this document itself supports, lowest first, and the intake check refuses a rung the folder cannot back: `argument-with-assumptions` and `proof` need a § Assumptions list; `implementation` needs a runner in the folder; `controlled-result` needs `fixtures/*.json`, a receipt table under § Results and a receipt of a run against a named, frozen version of the public suite (a run on the folder's own fixtures is `implementation`); `independent-reproduction` is a reproduction whose Operator differs from the parent proposal's; `real-world` is a release receipt, never a submission's claim (registry rule REG-07). **Parent revision** is the lineage: `none` for a first entry, otherwise `proposals/<slug>` of an existing folder, which a critique or reproduction names as the folder it sits in and a revision names as the entry it revises (REG-08).

## Claim

Name the one question this answers and say precisely what a good result would mean. Then list what it does not mean. A good result for one question says nothing about the other two.

- `one-each` is about counting one person once. It does not need the person's name, and a result must not be presented as proof of who somebody is.
- For `participation.reply.v1`, state the meaning for one reply, in one app, under one displayed rule. Identity, uniqueness, age, authorship, honesty and future behaviour are outside that claim.

An entry here is a record. It does not make a method part of any service. That needs its own reviewed claim and the [release policy](../docs/release-policy.md). The licence still lets anyone, including this project, use what you contribute in a paid service.

## Method

How the evidence is obtained. What the person does, what the app sends, what the service computes. Cite anything adapted from elsewhere.

## Inputs

**For every type and every question.** Made-up data only, in the folder and in your run. Do not use a real person's data as a test case or an example: not your own, not with consent, and not from a public data set. A changed copy of a real person's data is not made up, and neither is a picture or voice meant to look or sound like a particular real person. You may cite the totals of a published test. No images, sound, video, or face, eye, finger or voice templates in the folder, made-up ones included, because a reader cannot tell from the file whether a real person is in it. Describe them in words and numbers. No test of a live service without its owner's permission, and no instructions for getting past a check. Say what got through and how often, not how to do it.

Exactly which inputs are needed from the person, the app and the service. Personal text and cross-site identity fields are excluded from the base request. Explain any input that could identify a person and why there is no alternative.

**Limits on what is measured.** They apply to a method or revision addressed to `did-this`, and to everything addressed to `participation.reply.v1`. If an entry names several questions and one of them is `did-this`, they apply. They do not apply to a `benchmark` of code that others built, to a `critique` or a `replication` for the three questions, or to a method or revision for `here-now` or `one-each` alone. These must still declare every input, and say for each whether it could identify a person or describes a body or a way of moving or typing. A new method inside a benchmark, critique or replication is a `method`, and the rules for a method apply.

Where the limits apply, state as numbers: how many measurements the app sends per action and what each one is (whole-action durations between named events and small-integer event counts are the allowed kinds; per-key, per-character or per-event timings or intervals, pointer or touch traces, sensor readings, text and identifiers are not, and a method that needs one of them needs a new claim version, opened by a decision-log row, not a revision); the coarsest unit of each; whether any raw timing leaves the device; whether two results from the same person could be linked by anything the service keeps; and how long each input is held. A field present in a fixture but not read by the rule is declared here as fixture-only. Declared inputs are the backticked names in this section; fixtures carry no other keys. Where the limits apply, a submission whose inputs name a field outside the allowed kinds is returned with the field named (registry rule REG-06).

## Failure modes

Where the method fails, as measurable conditions: automated attempts it would support, humans it would reject or exclude, devices, assistive technology, locales, network conditions. State what the person sees in each case.

## Cost

Time for the person at the median and the slow tail. Requests and compute for the app and the service per check, including free runs. Any third-party dependency with a cost.

## Test plan

Synthetic fixtures in `fixtures/`, the harness or steps to run them, the expected results, and which of the five [release policy](../docs/release-policy.md) step 4 measures the fixtures can and cannot produce: **false acceptance** (automated attempts incorrectly supported ÷ labelled automated attempts), **false rejection** (human attempts given a determinate rejection ÷ labelled human attempts), **abstentions and abandonment**, **appeals**, and **time, total cost and completion by accessibility and device group**.

## Dependencies and rights

Dependencies with versions and licences. Patent constraints you know about. Required notices. Material you lack authority to license is left out. For a benchmark, name the code and its version, the licence of the code and of any model, and any rule about publishing test results. The result is about that version in that test, not about its makers.

## Open questions

What the next contributor should test. Each item is something concrete another operator can run.
