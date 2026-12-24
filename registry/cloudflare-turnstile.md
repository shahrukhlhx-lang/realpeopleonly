# Registry entry · Cloudflare Turnstile

| Field | Value |
|---|---|
| Slug | `cloudflare-turnstile` |
| Claim type | `participation`. The widget's token attests that a client completed a challenge in the page where a specific action (a form submission, a login, a reply) is about to happen. It is scoped to that page load and verified server-side once. It is not a claim about who the person is. |
| Data processed | Browser and device environment signals gathered by client-side JavaScript challenges ("proof-of-work, proof-of-space, probing for web APIs, and various other challenges", per the documentation); request metadata. The documentation states it "does not access, store, or transmit user communications, form entries, or other page inputs." It may set a pre-clearance cookie when the site enables it. No biometric, government ID or likeness processing. The detailed data practices are in Cloudflare's Turnstile privacy addendum, not read for this entry. |
| Operator | Cloudflare, Inc. · https://developers.cloudflare.com/turnstile/ · Not operated by realpeopleonly. |
| Licence and provenance | Proprietary hosted service; free plan ("up to 20 widgets per account", "10 hostnames per widget") and an enterprise plan. Client script and verification API are Cloudflare's. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). Documentation read and verified to resolve on 2026-12-23. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | **What it measures.** The challenge outcome is a risk decision about the client environment, not evidence that a person composed or chose this particular action; a legitimate browser driven by automation inherits the browser's signals. Cloudflare's own framing is reducing abuse, not proving participation. **Whom it excludes or burdens.** Visitors on browsers or privacy configurations whose web APIs fail the probes can be challenged interactively or blocked; the documentation does not publish failure rates or which configurations fail. The managed widget can require a visible interaction. The documentation states WCAG 2.2 AA compliance for the widget; it does not describe the experience of a failed or unsolvable challenge for assistive-technology users. **Cost to the person.** Usually none visible (non-interactive or invisible modes); an interactive checkbox in the managed mode's harder cases. **Cost to the app.** Free up to the plan limits; one script load per page and one server-side verification call per token; a dependency on Cloudflare's availability and on a single vendor's undisclosed risk model, which the app cannot audit or reproduce. **Against the brief.** It cannot be reproduced by someone who is not its author (the model is closed), and it does not state where it fails in measurable conditions; both are admission requirements in brief 0.1. |

## Why it is here

It is the most widely deployed approach to the nearest neighbouring problem (is this request from automation?) and the one most apps will compare any participation method against. Registering it fixes the comparison point and its limits in public.

## What to test next

- Write a synthetic fixture that pairs a Turnstile pass/fail with the composed-reply attestation fixture's cases, so the two can be reported side by side on the same labelled attempts. Both results are opaque here, so the first useful output is the agreement table, not a rate.
- Record, from the public documentation, the error codes an app receives on failure and what the recommended fallback is; this entry could not find them on the pages read.
