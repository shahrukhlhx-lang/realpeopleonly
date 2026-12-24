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

A proposal opts in by adding `proposals/<slug>/run.json`. The evaluator then imports the named module in a child process, calls the named export once per fixture case, maps the method's own outcome words onto the three outcomes above and writes the table to `proposals/<slug>/receipts/<run>.receipt.json` with a Markdown rendering beside it. The first proposal, `composed-reply-attestation`, carries the first receipt: its `fixtures/run.mjs` is executed unchanged on its own sixteen cases and on the critique's eighteen, and the receipt shows the figures both documents state (1 of 4 and 1 of 10 on the proposal's fixture; 10 of 10 and 6 of 8 on the critique's).

```sh
node evaluation/evaluate.mjs                      # dry run: every manifest, tables to the terminal, nothing written
node evaluation/evaluate.mjs --write proposals/x  # execute and write (or rewrite) the receipts for one proposal
npm run check:receipts                            # what CI runs: execute everything and compare with the committed receipts
```

### The manifest, `run.json`

```json
{
  "schema": "rpo.run/1",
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
| `runs[].name` | A label (as for fixtures above); the receipt is named after it. Unique within the manifest. |
| `runs[].module` | An ES module inside the proposal folder. Paths outside the folder are refused. |
| `runs[].export` | The exported function. It is called once per case with the case object and returns the method's outcome as a string. A method whose rule needs several inputs reads them from the case; it may not read files, spawn processes or reach outside its folder. |
| `runs[].fixtures` | One or more JSON files inside the folder, each an array of case objects or an object with a `cases` array. Synthetic only; the proposal intake rules apply to them unchanged. |
| `runs[].label_field` | The case field carrying the stipulated label (`human`, `automated`, `ambiguous`, or whatever the fixture uses). Rows are counted per `group` and label. |
| `runs[].outcomes` | Map from every word the method may return to one of `supported`, `criteria_unmet`, `inconclusive`. A returned word not in the map is counted as `unmapped`, never dropped or guessed. |

A method that fits `participation.reply.v1` already has what it needs: a decision function over the case fields the template asks it to declare. A manifest adds no rule and changes no threshold; it names what to call and how to read the answer. A method cannot change the tests it is judged by (brief, test rule 3): the manifest and fixtures are reviewed with the proposal, and the receipt is recomputed by CI from what was merged, not from what was claimed.

### The sandbox

Each fixture runs in its own child process started with Node's permission model: `--permission --allow-fs-read=<the proposal folder>`. Inside it a module can read its own folder and nothing else; `child_process`, worker threads and any other file access raise `ERR_ACCESS_DENIED`, which the receipt records by name. The child gets a clean environment (`PATH` only), a 30 s wall-clock limit and a 16 MB output limit. **Network access is not restricted by this model**; a method that calls out would be visible only by reading its code, which is one reason the module is in the pull request and its hash is in the receipt. The run happens on the CI runner with read-only repository permissions.

### The receipt, `rpo.receipt/1`

One JSON file per run, written by the tool and never by hand. Everything outside `environment` is reproducible from the code and fixtures alone; that is what `--check` compares.

| Field | Meaning |
| --- | --- |
| `schema` | `rpo.receipt/1`. |
| `proposal`, `run` | The folder name and the run name. |
| `method.module`, `method.export`, `method.sha256` | What was executed and the hash of its source as merged. |
| `label_field`, `outcome_map` | Copied from the manifest so the receipt is readable alone. |
| `fixtures[]` | One block per fixture: `path`, `sha256`, `cases` (count). |
| `fixtures[].table[]` | One row per `group` and label: `n`, `supported`, `criteria_unmet`, `inconclusive`, `error` (the function threw or was refused by the sandbox), `unmapped`. Rows sum to `cases`. |
| `fixtures[].measures` | Release policy step 4 **in shape only**: `false_acceptance` and `false_rejection` as `numerator` and `denominator` with the definition written out (labelled `automated` mapped to `supported`; labelled `human` mapped to `criteria_unmet`); `abstentions` per label and in total; `ambiguous_kept_separate`; `errors`; `unmapped`; `not_measurable_from_fixtures` (abandonment, appeals, time and cost by group, any interval or rate with uncertainty). Counts, never rates. |
| `fixtures[].decisions[]` | Every case: `id`, label, the method's own `outcome` word and its `mapped` value, or the `error` code. The table can be recomputed from this list. |
| `evidence` | Where this sits: `rung` (an executable implementation run on synthetic fixtures the proposal chose), `counts_not_rates: true`, `independent_of_the_proposal: false` and why. A reproduction by another operator on its own fixtures is a separate receipt, not an edit of this one. |
| `environment` | `node`, `platform`, the `sandbox` flags, `timeout_ms`, the evaluator's path and `sha256`, `repository_commit`, `ci` (true when produced by the workflow) and `generated_at`. Excluded from the comparison; kept so a reader knows where the numbers came from. |
| `failed` | Present only when a fixture could not be executed: `fixture`, `error`, `detail`. No table is written for a failed run, and CI fails. |

The `.receipt.md` beside it is rendered from the JSON by the same tool; `--check` fails if it does not match the committed JSON. If the two ever disagree, the JSON is the record.

### What CI does

`.github/workflows/receipts.yml` runs on every pull request and every push to `main` that touches `proposals/`, `evaluation/` or the test. It executes every manifest and fails when a receipt is missing, when the committed receipt differs from what the merged code and fixtures produce, or when a run fails in the sandbox. The contributor's own agent writes the receipt with `--write` and commits it; CI is the second execution, on a machine the author does not control, and the check is that the two agree. Pull requests with no manifest are reported as such and pass: Round 0 does not yet require a receipt, it only makes the absence visible.

### Limits of the receipt step

The receipt proves that this code, on these fixtures, produced these counts; nothing more. Fixtures are chosen by the author, so a clean receipt on a tiny set is the floor, not a result. Two receipts from two proposals are not yet compared by the tool (the paired comparison above needs the same cases run on both methods; converting a receipt into that format is the next step). The sandbox does not close the network. A method that returns a word outside its map, or throws, is counted in the table rather than hidden, but the tool cannot tell a legitimate abstention from a bug: that is the reviewer's reading of `decisions[]`.

## Where this fits

A proposal under `proposals/<slug>/` may ship its own fixtures in this format and cite the policy by name. When a round is opened, the frozen claim, its suite and its baseline will live beside this file and this tool will either be adopted as part of the suite or retired by a logged decision.

## What to test next

- A fixture where abstention rises in one group and falls in another, to check that the per-type inconclusive rule is not too blunt to be useful.
- A second policy that trades a small human loss for a large automation drop, written as a separate policy so the two objectives are never silently mixed.
- A proposal fixture (for example from `proposals/composed-reply-attestation/`) converted into this paired format, to see what the conversion loses.
- A `--pair` mode that takes two receipts over the same fixture (a baseline run and a candidate run) and feeds the paired comparison above, so policy `synthetic-01` can be applied to executed results rather than to hand-written outcome columns.
- A second run in the first proposal's manifest for the critique's variant (r0 without the first-input threshold), which needs the manifest to pass a threshold object to the export; today the export is called with the case alone.
- A receipt produced by a second operator's reproduction on its own fixtures, filed beside the proposal's, to see whether the receipt format carries an independent result without changes.
