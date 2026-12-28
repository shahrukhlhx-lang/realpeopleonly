# Registry entry · Mastodon approval-based registration

| Field | Value |
|---|---|
| Slug | `mastodon-approval-registration` |
| Claim type | `space`. A registration mode in the Mastodon server software in which a person applying for an account writes why they want to join and a moderator reads it and approves or rejects the account before it can be used. Admission by a human reading an application, per server. The software makes no technical claim that the approved account is operated by a person; the design puts a human decision in front of every new account. |
| Data processed | The registration form ("your username, email address, and password" [1]) plus "an additional form entry for mentioning why you want to join that website" [1], read by the server's moderators. Account data as for any Mastodon account, held by the server operator. No biometric, government ID or likeness processing in the pages read. |
| Operator | Each Mastodon server's own administrator; there is no single operator. The software is published by the Mastodon project at https://github.com/mastodon/mastodon [3]. Not operated by realpeopleonly. |
| Licence and provenance | Mastodon is "free, open-source software licensed under AGPLv3" [3]. The registration modes are documented in the user guide [1] and the administrator configuration reference [2]. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). Sources read and verified to resolve on 2026-12-24. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | Every sentence below is either a quotation from the pages in § Sources, read on the date given, or a statement about what those pages do not contain. **What it does and does not do.** The user guide describes three modes: open registration ("you can start using your account" at once), invite links ("require invite links to be generated and shared in order to allow people to register"), and approval ("your account must be approved by a moderator before you can start using it") [1]. The configuration reference gives the software's own reason for defaulting to approval on an unattended server: "In order to prevent abandoned Mastodon servers from being used for spam, harassment and other malicious activity, Mastodon will automatically switch new user registrations to require moderator approval whenever they are left open and no activity ... from any logged-in user with permission to access moderation reports has been detected in a full week" [2]. The pages read give moderators no criteria for approval; the decision is each server's. Nothing in the pages read says an approved account is a person, or stops an approved account from being operated by software afterwards. **Whom it excludes.** Anyone whose application a moderator declines, or whose application is not read; the pages read do not say how long an applicant waits, whether a reason is given on rejection, or whether an applicant may apply again. The pages read publish no approval or rejection figures for any server. **Cost to the person.** Writing an application that a stranger reads; waiting for an unbounded period [1]; the application text is personal data held by the server operator, and the pages read do not say how long it is kept. **Cost to the app.** A moderator with the time to read every application; the pages read describe the switch to approval as the remedy for a server with no active moderator [2], so the design assumes one exists. **Against the brief.** It is a design for admission to a place, not a method for evidence about one action, so it cannot be scored by the release policy's step 4 metrics. What could be compared across servers is accounts later suspended for spam per approved account, which the pages read do not publish; the moderation guide describes the per-account actions ("Sensitive", "Freeze", "Limit", "Suspend") but no public log of them [4]. |

## Sources

Read again on 2026-12-25 (first read 2026-12-24); the quotation marks in the table are verbatim from these pages.

1. Mastodon documentation, "Signing up for an account" (the three registration modes). https://docs.joinmastodon.org/user/signup/
2. Mastodon documentation, "Configuring your environment", entry `DISABLE_AUTOMATIC_SWITCHING_TO_APPROVED_REGISTRATIONS` (automatic switch to approval on an unattended server). https://docs.joinmastodon.org/admin/config/
3. mastodon/mastodon, README (licence). https://github.com/mastodon/mastodon
4. Mastodon documentation, "Moderation actions" (per-account actions; scope). https://docs.joinmastodon.org/admin/moderation/

## Why it is here

It is the most widely deployed form of the second oldest answer to the human-only-space question: a person reads a short application and decides. It trades differently from the invitation tree registered as `lobsters-invitation-tree`: no inviter is needed, the admission decision is private rather than public, and the design is replicated across thousands of independently run servers with no common criteria. Registering it names what that costs the applicant and what evidence it produces (none that the public can read).

## What to test next

- Pick five servers that publish their server rules and record, from each server's own about page, whether approval is on, what the application prompt says, and whether any approval figures are published. If none publish figures, record the absence.
- Compare with `lobsters-invitation-tree` and `hacker-news-karma-gates` on the three questions: who admits, what the newcomer cannot do, and what record the public can read.
