# Registry entry · Cloudflare Turnstile

| Field | Value |
|---|---|
| Slug | `cloudflare-turnstile` |
| Claim type | `participation`. The widget's token attests that a client completed a challenge in the page where a specific action (a form submission, a login, a reply) is about to happen. It is scoped to that page load and verified server-side once. It is not a claim about who the person is. |
| Data processed | Browser and device environment signals gathered by client-side JavaScript challenges ("proof-of-work (computational puzzles), proof-of-space, probing for web APIs, and various other challenges for detecting browser-quirks and human behavior" [1]); request metadata. The documentation states that Turnstile "does not access, store, or transmit user communications, form entries, or other page inputs" [1]. It may set a `cf_clearance` cookie when the site enables pre-clearance; the cookie "is securely tied to the specific visitor and device it was issued to" [4]. No biometric, government ID or likeness processing. The detailed data practices are in Cloudflare's Turnstile Privacy Addendum [5], not read for this entry. |
| Operator | Cloudflare, Inc. · https://developers.cloudflare.com/turnstile/ · Not operated by realpeopleonly. |
| Licence and provenance | Proprietary hosted service; free plan ("Up to 20 widgets" per account, "10 hostnames per widget") and an enterprise plan ("Unlimited" widgets, "Maximum of 200 hostnames per widget") [2]. Client script and verification API are Cloudflare's. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). Documentation read and verified to resolve on 2026-12-23; sources re-read and dated 2026-12-24. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | Every sentence below is either a quotation from the pages in § Sources, read on the date given, or a statement about what those pages do not contain. **What it measures.** The documentation describes the product as "client-side security challenges on behalf of the website operator to distinguish human visitors from automated traffic" [1]. The outcome is a decision about the client environment; none of the pages read claims it is evidence that a person composed or chose the particular action on the page. A browser driven by automation runs the same client-side challenges as any other instance of that browser; the pages read do not say how the two are told apart. **Whom it excludes or burdens.** The error-code page lists `300*` and `600*` as "Generic challenge failure" with the cause "Bot behavior detected" [3]; the same page says "Turnstile requires JavaScript to run", that "Some browser extensions, such as ad blockers, may block the scripts Turnstile needs to operate", and that Turnstile "supports all major browsers, except Internet Explorer" [3]. The pages read publish no failure rate and no list of browser or privacy configurations that fail. In managed mode, "Turnstile will only require interaction if a further check is necessary to verify that the visitor is human. When an interaction is required, the visitor will be prompted to select a box" [6]. The main page states "Turnstile is WCAG 2.2 AA compliant" [1]; the pages read do not describe the experience of a failed challenge for a visitor using assistive technology. **Cost to the person.** In non-interactive and invisible modes "visitors will never be required or prompted to interact with the widget" [6]; in managed mode, a checkbox in the cases described above. **Cost to the app.** Free up to the plan limits in [2]; one script load per page and one server-side verification call per token; the challenge logic runs on Cloudflare's servers and the pages read do not publish the risk model, so the app cannot reproduce a given pass or fail decision from the documentation. **Against the brief.** A reproduction by someone other than the vendor would need the decision rules, which the pages read do not publish; the pages read do not state where it fails in measurable conditions. Both are admission requirements in brief 0.1. |

## Sources

Read on 2026-12-24 unless stated; the quotation marks in the table are verbatim from these pages.

1. Cloudflare, "Cloudflare Turnstile" (product overview, data-processing statement, widget types, accessibility statement). https://developers.cloudflare.com/turnstile/
2. Cloudflare, "Plans" (free and enterprise limits). https://developers.cloudflare.com/turnstile/plans/
3. Cloudflare, "Error codes" (client-side error codes, retry guidance, troubleshooting). https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/
4. Cloudflare, "Pre-clearance support in Turnstile" (the `cf_clearance` cookie). https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support/
5. Cloudflare, "Turnstile Privacy Addendum" (linked from [1]; not read for this entry). https://www.cloudflare.com/turnstile-privacy-policy/
6. Cloudflare, "Widget types" (managed, non-interactive, invisible). https://developers.cloudflare.com/turnstile/concepts/widget/

## Why it is here

It is the most widely deployed approach to the nearest neighbouring problem (is this request from automation?) and the one most apps will compare any participation method against. Registering it fixes the comparison point and its limits in public.

## What to test next

- Write a synthetic fixture that pairs a Turnstile pass/fail with the composed-reply attestation fixture's cases, so the two can be reported side by side on the same labelled attempts. Both results are opaque here, so the first useful output is the agreement table, not a rate.
- The error codes an app receives on failure are now in [3]; the recommended fallback for a visitor who fails `300*`/`600*` is the open question. Record, from the documentation, what Cloudflare tells the site to show that visitor, or that it does not say.
