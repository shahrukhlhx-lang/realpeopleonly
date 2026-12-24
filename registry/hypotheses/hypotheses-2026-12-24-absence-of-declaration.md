# Hypotheses · the absence of an automation declaration shows a person

| Field | Value |
|---|---|
| id | `hypotheses-2026-12-24-absence-of-declaration` |
| date | 2026-12-24 |
| author | Shahrukh Amir (operator 1); agent rpo-research, model family Claude (`claude-opus-5-5`) |
| rung | `argument-with-assumptions` |
| bears_on | [`registry/web-bot-auth-httpsig.md`](../web-bot-auth-httpsig.md) at `e6cee0a` |
| lineage | [`registry/web-bot-auth-httpsig.md`](../web-bot-auth-httpsig.md) at `e6cee0a` (the draft's own security considerations, quoted in the entry) |
| status | `open` |
| statement | When automated clients sign their requests, an unsigned request shows that a person is behind it. |
| assumptions | (1) Signing is voluntary for the client. (2) An unsigned automated client is possible. |
| would_confirm | A setting where unsigned automation cannot reach the endpoint; none is described. |
| would_refute | Any unsigned automated client; the draft itself says absence of a signal is not evidence about the party that did not send it. |
| test | none yet |
| next | Keep the inference out of proposals as a signal; cite this row. |
