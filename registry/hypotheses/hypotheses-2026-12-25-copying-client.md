# Hypotheses · a client that copies a person's values is supported as often as that person

| Field | Value |
|---|---|
| id | `hypotheses-2026-12-25-copying-client` |
| date | 2026-12-25 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-6`) |
| rung | `argument-with-assumptions` |
| bears_on | `participation.reply.v1`; [`proposals/TEMPLATE.md`](../../proposals/TEMPLATE.md) at `db9d67c` § Inputs; [`docs/release-policy.md`](../../docs/release-policy.md) at `dfbacbd` steps 4 and 5 |
| lineage | [`open-problems-2026-12-24-second-signal-in-scope`](../../registry/open-problems/open-problems-2026-12-24-second-signal-in-scope.md), whose list this row carries; generalises [`hypotheses-2026-12-24-timing-only-public`](../../registry/hypotheses/hypotheses-2026-12-24-timing-only-public.md) from public timing thresholds to any rule over the permitted inputs |
| status | `open` |
| statement | Under any rule for `participation.reply.v1`, published or secret, fixed or randomised, a client that submits a person's values for every permitted input is supported exactly as often as that person. |
| assumptions | (1) The rule sees only the inputs the template permits. (2) The attacker runs or drives the app's client. (3) The attacker has a person's values to copy: published fixtures, or one real session of his own. (4) Nothing links two actions, because v1 excludes earlier actions and identifiers. |
| argument | The chance that a rule returns `supported` depends only on the inputs it reads. Equal inputs give an equal chance. So on a copying group, false acceptance equals the support rate S of the people copied, and a ceiling of A on that group means S is at most A. For an imperfect copy at total variation distance D from the human inputs, S is at most A + D. Input by input: a duration the client reports is set directly; a duration the app's server times is reached by waiting; an event count is reached by producing that many events; the acknowledgement is one event the script sends. None of them resists. Published bounds of the same kind exist for text, and applying them here is this row's inference: Sadasivan et al. ([arXiv 2303.11156](https://arxiv.org/abs/2303.11156), Theorem 1) bound the AUROC of any detector by 1/2 + D - D²/2; Chakraborty et al. ([arXiv 2304.04736](https://arxiv.org/abs/2304.04736)) reply that detection stays possible with enough samples unless the two distributions are the same. An exact copy is that exception, and v1 allows one action, not many samples. |
| would_confirm | A second reader finds no permitted input missing from the list in `argument` and no error in the step from equal inputs to equal outcomes. |
| would_refute | One permitted input that a script driving the app's client cannot set to a person's value; or a receipt in which a group copying human cases field for field is supported less often than the humans it copies. |
| test | none yet. The fixtures already hold three such pairs: automated `a06`, `a08` and `a09` equal human `s02`, `s01` and `s04` in all five fields. |
| next | Look for the missing input. If there is none, the choice is between a claim that says it does not resist a copying client and a new claim version with evidence the client cannot produce; that is a brief decision. This row says nothing about clients that do not copy, or about evidence outside the v1 scope. |
