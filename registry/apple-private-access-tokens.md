# Registry entry · Apple Private Access Tokens (Privacy Pass)

| Field | Value |
|---|---|
| Slug | `apple-private-access-tokens` |
| Claim type | `existence`. Apple describes the tokens as proof "when HTTP requests are coming from legitimate devices without disclosing someone's identity." The claim is that a real device and account stand behind the request, not that a person took part in a specific action, and not who the person is. |
| Data processed | Device and account attestation performed by Apple as the attester (the device's and Apple ID's standing; Apple's documentation describes it as not disclosing identity to the website). The website sees only a blind-signed token: token type, issuer name, an optional 32-byte redemption context and the origin name, returned in an `Authorization: PrivateToken` header. Token type 2 uses publicly verifiable RSA blind signatures. No biometric, government ID or likeness data reaches the website; what Apple processes on-device to decide "legitimate" is not published in the pages read. |
| Operator | Apple Inc. (attester, in iOS 16, iPadOS 16 and macOS Ventura and later) · https://developer.apple.com/news/?id=huqjyh7k · Token issuers named by Apple's documentation: Cloudflare and Fastly. The protocol is the IETF Privacy Pass architecture. Not operated by realpeopleonly. |
| Licence and provenance | Protocol: open IETF specifications (Privacy Pass). Attester: Apple's proprietary service, no licence to third parties. Issuers: Cloudflare's and Fastly's hosted services. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). Apple's developer note read and verified to resolve on 2026-12-23. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | **What it measures.** Device and account legitimacy at Apple's discretion. A token says nothing about which action followed, whether a person or a script on that legitimate device made the request, or whether the same person is behind two requests (unlinkability is a design goal). **Whom it excludes.** Everyone not on a supported Apple device: Android, Windows, Linux, older Apple systems, and Apple users whose account or device fails Apple's undisclosed attestation. Apple's own guidance: "Make sure that any clients that don't support tokens still can access your website!" So it can only ever reduce friction for one population and must be paired with a fallback for the rest; the fallback is where the equity question lives. **Cost to the person.** None visible when it works; nothing to do. **Cost to the app.** Implementing the token challenge and issuer verification; dependence on three vendors (Apple, and an issuer) whose decision rules are not public and cannot be reproduced; the attester is the platform vendor, so a person's standing with Apple becomes a condition of access to a third party's site. **Against the brief.** Not reproducible by a third party; failure conditions not stated as measurable; the claim is about a device, not an action. **Guardrail.** This is an `existence` approach. realpeopleonly registers it for comparison and does not operate it, offer it through its API or show it as a tick without counsel's written view, a privacy assessment and a separate approval record. |

## Why it is here

It is the clearest example of the "a person exists behind this device" claim issued at platform level with strong unlinkability, which is the claim many people confuse with participation. Having it registered beside a participation method makes the difference visible.

## What to test next

- Document, from the IETF Privacy Pass drafts, exactly what the issuer learns and what the origin learns, as a two-column table; this entry summarises Apple's note only.
- Find whether Apple publishes any rate at which supported devices are refused a token. If no figure exists, record that absence as the limit.
