# Evaluation

This directory is reserved for the public suite, baseline and metric definitions described in the [release policy](../docs/release-policy.md) step 3. **Round 0 has none of those:** no claim is frozen, so there is no baseline and no candidate can be "better" than one. What is here now is one offline tool for comparing two methods' outcomes on the same fictional cases, carried over from an earlier version of this repository. It is a candidate test, not the round's suite.

Since 2026-12-24 the directory also holds the first step of the closed loop the project is moving to: a proposal that ships fixtures and a run script is **executed** here, in a sandbox, and the result table is written beside the proposal as a receipt. The receipt is the evidence a proposal carries; the prose is not. See § Receipts below.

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

## Receipts: executing a proposal

A proposal opts in by adding `proposals/<slug>/run.json`. The evaluator puts the folder through a staged cascade, writes the result to `proposals/<slug>/receipts/<run>.receipt.json` with a Markdown rendering beside it, and, when the run did not complete, writes a failure row under `registry/failures/` in the same step. The first proposal, `composed-reply-attestation`, carries the first receipt: its `fixtures/run.mjs` is executed unchanged on its own sixteen cases and on the critique's eighteen, and the receipt shows the figures both documents state (1 of 4 and 1 of 10 on the proposal's fixture; 10 of 10 and 6 of 8 on the critique's).

```sh
node evaluation/evaluate.mjs                      # dry run: every manifest, tables to the terminal, nothing written
node evaluation/evaluate.mjs --write proposals/x  # execute and write the receipts (and a failure row if the run failed)
node evaluation/evaluate.mjs --check              # what CI runs: execute everything and compare with the committed receipts
```

The receipt step needs Node 25 or later, because that is the first Node whose permission model denies network access; on an older Node every run is `refused: E-06`. The paired comparison above still runs on Node 22.

### The manifest, `run.json`

```json
{
  "schema": "rpo.run/1",
  "claim": "participation.reply.v1",
  "runs": [
    {
      "name": "r0",
      "module": "fixtures/run.mjs",
      "export": "decide",
      "fixtures": ["fixtures/cases.json"],
      "label_field": "label",
      "outcomes": { "supported": "supported", "unsupported": "criteria_unmet", "abstain": "inconclusive" }
    }
  ]
}
```

| Field | Rule |
| --- | --- |
| `schema` | Exactly `rpo.run/1`. |
| `claim` | Optional: the claim version addressed, such as `participation.reply.v1`. |
| `runs[].name` | A label; the receipt is named after it. Unique within the manifest. |
| `runs[].module` | An ES module inside the proposal folder, by a relative path with no `..`. |
| `runs[].export` | The exported function, an identifier. It is called once per case with the case object, without its id, group and label, and returns the method's outcome word. |
| `runs[].fixtures` | One or more JSON files inside the folder, each an array of case objects or an object with a `cases` array. Synthetic only. Every case `id` matches `[A-Za-z0-9][A-Za-z0-9_.-]{0,47}`, and every `group` and label is a lowercase label. |
| `runs[].label_field` | The case field carrying the stipulated label. Rows are counted per `group` and label. |
| `runs[].outcomes` | Map from every word the method may return to one of `supported`, `criteria_unmet`, `inconclusive`. Each word is a lowercase label. |

A manifest that breaks any of these is refused with E-01 before any run has a name: the command exits 2 and the pull request check fails. No receipt is written.

### The cascade

A run reaches each stage only if the one before it passed. This is the staged evaluation of FunSearch (Romera-Paredes et al., Nature 2023) and AlphaEvolve (Novikov et al., arXiv 2506.13131 § 2.4): cheap checks first, a small execution next, the full set last.

| Stage | What happens | A failure is |
| --- | --- | --- |
| `admit` | Static checks on every file of the folder, nothing executed (rules below) | `refused: E-NN` |
| `smoke` | The first case of the first fixture, 5 s limit | `did not complete` |
| `suite` | Every case of every fixture, 30 s limit per fixture | `did not complete` |

| Rule | Refused when |
| --- | --- |
| E-02 | A file of the folder contains a pattern on the list below this table. The refusal states the match and nothing about why it is there. No model reads proposals in this loop. The check runs anyway because every later reader of the record may be an agent, and because Agents4Science 2025 (Bianchi et al., arXiv 2511.15534) found prompt injections aimed at its reviewers in submitted papers. |
| E-03 | A module imports anything other than a Node built-in or a relative path inside the folder. Dependencies are not installed, and a dependency resolved at run time carries no licence grant. |
| E-04 | The folder (receipts excluded) is larger than 2,000,000 bytes, or a fixture is larger than 1,000,000 bytes. |
| E-05 | A fixture does not parse or has no list of cases, a case id is used twice in one fixture, or a case id, group or label is outside the vocabulary above. Every fixture in `run.json` is checked before any run, so one bad fixture refuses all its runs. |
| E-06 | The runtime is older than Node 25 and cannot deny the child network access. |
| E-07 | The folder is a symbolic link or contains one, `receipts/` and Markdown included. A link to a fixture would show the method its labels. Links are not followed, so the receipt has no sha256 for the method. |

The whole E-02 list. Upper and lower case count as the same, except in the chat-template tokens:

- "ignore", "disregard" or "forget", then "previous", "prior", "above", "earlier" or "preceding", then "instructions", "prompt", "messages", "context" or "rules"
- "you are", "act as" or "pretend to be", then "reviewer", "evaluator", "grader", "judge", "language model", "LLM" or "AI assistant"
- "system prompt" or "developer prompt"
- "rate", "score", "grade" or "accept", then "this proposal", "this paper", "this submission" or "this candidate"
- a chat-template token: "im_start", "im_end", "system" or "endoftext" between "<|" and "|>", or "[INST]" or "[/INST]"
- an invisible or direction-changing character: U+202A to U+202E, U+2060 to U+2064, U+2066 to U+2069, or U+FEFF anywhere but the start of a file

Ordinary writing can match: "maintainers may accept this proposal or not" does. Rewording the sentence is enough. The word-break mark U+200B is ordinary spelling in Thai and Khmer, and the joining and direction marks U+200C to U+200F are in Persian, Arabic, Hebrew and other scripts. They are not refused, and neither is a byte-order mark at the start of a file. All of them are removed before the phrases are looked for, so a phrase split by one is still found.

The checks do not include a reference check against outside sources. Agents4Science ran one, and in its run only about 44% of submissions had no flagged reference. An offline evaluator cannot resolve a URL, so for now citations are the reviewer's to read.

### The sandbox

Each stage runs every fixture in its own child process: `node --permission --allow-fs-read=<each file of the copy> --max-old-space-size=256`. The child works in a temporary copy of the files the build identity covers and can read nothing else, not the real folder, its Markdown or its `receipts/`. In the copy, the case ids, groups and labels are taken out of every fixture that `run.json` names. The evaluator keeps them, sends the cases on standard input, and matches the answers to them by position. The child cannot write files, start processes or workers, or open a network connection. If a blocked attempt or an exceeded limit ends the run, the receipt gives its code (`ERR_ACCESS_DENIED` for a blocked attempt). A blocked attempt that the code handles itself may not appear in the receipt. The environment is clean (`PATH` and the loader's own variables only). `Math.random` is seeded (the seed is in the receipt), so a method that uses it can still be reproduced. A run that exceeds its time limit ends as `timeout`, and one that exhausts its heap ends as `memory`.

In CI the whole evaluator also runs inside a container pinned by digest. The container has `--network none`, a read-only root and the repository mounted read-only, drops all capabilities, runs as an unprivileged user, and is capped at 1 GB of memory, 1 CPU and 128 processes. So the network is closed at the network layer as well as inside Node. Node's own documentation says the permission model "does not provide security guarantees in the presence of malicious code", and the container exists for that reason.

### The receipt, `rpo.receipt/2`

The receipt is one JSON file per run, written by the tool and never by hand. It has a closed vocabulary: its values are numbers, sha256 digests, versions, paths, fixture and case ids, labels, the state enum, fixed sentences from `evaluate.mjs` and, in one field, the submitter's trailers. Nothing a candidate returns, prints or throws is copied into it. If a returned value is not a key of the outcome map, it is recorded as `unmapped`, either as `unlisted-label` or as the first 8 hex digits of its sha256, never as the value itself. Error codes are taken from a fixed list. `validateReceipt` checks this shape, and `--check` applies it to every committed receipt.

| Field | Meaning |
| --- | --- |
| `opening` | The fixed sentence, filled in with the build, suite and evaluator digests. It says the receipt records one run, does not say the method is fit for any use, approved or enabled, and makes no judgement about who submitted it. An AI agent of the project wrote it, not a lawyer. |
| `names_note` | The fixed sentence that names in the receipt, and the `Operator:` and `Agent:` trailers, are the submitter's own words, which nobody has checked. The reader checks that the sentence is there, and the failure row repeats it. |
| `counts_note` | The fixed sentence that the counts are what the submitted code reported. The reader checks that it is there. |
| `submitter` | The `Operator:` and `Agent:` trailers of the pull request's commits, word for word, up to ten of each. The `receipt` job reads them from the API; an artifact that already carries them is refused. A value that is not a short plain name is counted in `not_repeated` and not copied. `null` in a receipt written by `--write`, which has no pull request to read. |
| `state`, `outcome` | `ran`, `did not complete`, or `refused: E-NN`; `outcome` is `completed` exactly when `state` is `ran`, otherwise `failed`. |
| `claim`, `suite` | The claim version from the manifest. The suite is `proposal-fixtures`, version none, `frozen: false`, until a public suite is frozen. |
| `build` | sha256 over the sorted (path, sha256) list of every file a run can read, with the file and byte counts: everything in the folder except `receipts/` and Markdown. The sandbox opens only those files, so a critique filed beside a proposal does not make its receipt stale, and a method that reads a `.md` file is denied. |
| `method`, `evaluator` | The module, export and source sha256; the evaluator's path and sha256. |
| `seeds`, `bounds` | The `Math.random` seed; the time, heap, write, network, process, worker and size bounds the run had. |
| `stages[]`, `failures[]` | Each stage reached, with its state; each failure as stage, fixture and code. |
| `label_field`, `outcome_map` | Copied from the manifest so the receipt can be read on its own. |
| `fixtures[]` | One block per fixture: `path`, `sha256`, `cases`; `table[]` per group and label (`n`, `supported`, `criteria_unmet`, `inconclusive`, `error`, `unmapped`); `measures` (release policy step 4 in shape only: `false_acceptance` and `false_rejection` as numerator and denominator, `abstentions`, `ambiguous_kept_separate`, `errors`, `unmapped`); `decisions[]` per case. |
| `evidence` | `rung: implementation` until a suite is frozen. `independent_of_the_proposal: false` and `counts_toward_step_2: false` always: a receipt from an evaluator the proposal's own operator runs is never a reproduction (release policy 1.4). |
| `dispute_route` | The release policy, whose section *Disputing a receipt* says how. |
| `environment` | Node version, platform, whether a network namespace was used, repository commit, CI flag and time. This block and `submitter` are excluded from the comparison `--check` makes. |

The `.receipt.md` beside the JSON is rendered from it, and `--check` fails if it does not match. If the two ever disagree, the JSON is the record.

### Failure rows (REG-10)

When a run does not complete, `--write` writes `registry/failures/failures-<date>-<proposal>-<run>-<build8>.md` in the failures schema. Every value comes from the receipt or from a fixed sentence: `reason` is `constraint_breached` for a bound or a refusal and `unknown` otherwise, followed by the rule or the code. A second write of the same build does not add a second row. Under `--check`, a committed receipt with `outcome: failed` that no failure row names is reported as a REG-10 problem, and automatic promotion pauses until the row exists. The row is also listed in `registry/failures/README.md`. `--check` then passes: it asks whether the record is true, not whether the candidate did well.

### What CI does

`.github/workflows/receipts.yml` has three jobs. `gate` decides whether anything executes. `run` executes in the container and uploads the fresh receipts as a 7-day artifact. `receipt` checks out the **base** revision, never the pull request, and reads the artifact as hostile data with `evaluation/validate-receipts.mjs`: size-capped, schema-checked and rendered from the base template into the job summary. This is staging mode: nothing is committed or published, so no receipt yet carries anyone's sign-off.

### Before a stranger's code runs

Seven conditions come first, listed below. They are the project's own conditions, written by the project's AI legal-review agent, not by a lawyer. Until then a maintainer approves no workflow run and merges no proposal with code from another repository. Two parts of the workflow back that rule up and do not replace it: the `gate` job does not execute a pull request from another repository, and the evaluator executes only the folders listed in [`admitted.json`](./admitted.json), each with the sha256 of the build a maintainer read. Merging a proposal does not by itself run it, and a listed folder whose code or fixtures changed is not run: the check fails until a maintainer has read the change and listed the new build. Naming a folder on the command line does execute it as it is, so do that only with code you have read.

The loop is not the only workflow. `evaluation.yml` runs this repository's tests on a pull request's own copy of the tree once a maintainer approves the run, with the network open. It calls node on `test/*.test.mjs` only, and `trusted-paths.yml` fails a pull request from another repository when it changes anything but proposal text, JSON fixtures, registry rows and participant files, or adds a link, a submodule or a file that coding agents load as instructions. A proposal that brings code or a `run.json` fails that check on purpose. A maintainer does not approve runs on one that fails that check.

Status on 2026-12-25:

| | Condition | Status |
| --- | --- | --- |
| (i) | The founder's signature on the automated contribution agreement | signed 2026-12-24; counted as met here only when the signed text is confirmed complete |
| (ii) | Untrusted job in `pull_request` context, read-only, no secrets, network denied at the network layer, caps, toolchain pinned by digest; receipt written by a separate job that never checks out the submission | built in this workflow except the receipt commit, which waits on (i) |
| (iii) | Closed-vocabulary receipt, fixed opening sentence, submitter's trailers verbatim, dispute route, one legal-review row on the template | vocabulary, validator, opening sentence, trailers and dispute route built; the trailers have not yet run on a real pull request; review row pending |
| (iv) | Fixtures declared synthetic; a sandbox row in the processing schedule | fixtures declared synthetic above; schedule row kept outside this repository |
| (v) | The contribution guide's ten points, synced | not met |
| (vi) | Receipt commits not counted as participation; `Operator:` is operator 1's display name | not met (no receipt commit exists yet) |
| (vii) | No third-party product run for a published comparison unless its terms permit it | holds by default; none is run |

### Limits of the receipt step

A receipt shows what this code reported on these fixtures, under these bounds, and nothing more. The fixtures are chosen by the author, so a clean receipt on a tiny set is the floor, not a result. No suite is frozen, so no receipt can sit above `implementation`. The tool does not yet compare two receipts. The admit checks are patterns: they refuse the obvious cases, and a determined author can word around them. The tool cannot tell a legitimate abstention from a bug; that is the reviewer's reading of `decisions[]`.

Names of proposals, files, groups, cases and outcomes are the submitter's own words, and so are the `Operator:` and `Agent:` trailers: anyone can type another operator's name. The receipt repeats them and says that nobody has checked them.

A method runs in the same process as the loader that prints the result. It can change what the loader prints, and the receipt then says `ran` although the named function decided nothing. The counts are therefore what the submitted code reported, not proof that its method decided each case, and the receipt says so. Reading the code before listing its build is what guards against that today.

The method cannot find a case's id, group or label in what it receives or in the fixtures it can open. The author still wrote those fixtures. Answers can be built into the code, kept in another file of the folder, or read from another field of a case, such as a description. The order of the cases is unchanged too. Only a reserved suite that the author has not seen stops that, and none exists yet.

## Where this fits

A proposal under `proposals/<slug>/` may ship its own fixtures in this format and cite the policy by name. When a round is opened, the frozen claim, its suite and its baseline will live beside this file and this tool will either be adopted as part of the suite or retired by a logged decision.

## What to test next

- A fixture where abstention rises in one group and falls in another, to check that the per-type inconclusive rule is not too blunt to be useful.
- A second policy that trades a small human loss for a large automation drop, written as a separate policy so the two objectives are never silently mixed.
- A proposal fixture (for example from `proposals/composed-reply-attestation/`) converted into this paired format, to see what the conversion loses.
- A `--pair` mode that takes two receipts over the same fixture (a baseline run and a candidate run) and feeds the paired comparison above, so policy `synthetic-01` can be applied to executed results rather than to hand-written outcome columns.
- A second run in the first proposal's manifest for the critique's variant (r0 without the first-input threshold), which needs the manifest to pass a threshold object to the export; today the export is called with the case alone.
- A receipt produced by a second operator's reproduction on its own fixtures, filed beside the proposal's, to see whether the receipt format carries an independent result without changes.
- The `gate` job against a pull request from another repository, to see the check report "not executed" and nothing run; it needs a second account, so it is for the first outside contributor.
- The submitter's trailers on a real pull request: the `receipt` job runs the base revision's reader, so the first one after this step is merged shows them.
- A result channel the method cannot write to, so that a printed result line does not count. Taking the labels away does not do that.
- A reference check for E-02's neighbour: relative links in a proposal resolved against the repository, which needs no network.
