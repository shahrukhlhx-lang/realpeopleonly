# Registry entry · Lobsters invitation tree

| Field | Value |
|---|---|
| Slug | `lobsters-invitation-tree` |
| Claim type | `space`. A design for a human-scale discussion site in which every member was invited by an existing member, the whole invitation tree is public, every moderator action is public, and new members are restricted for their first seventy days. The site makes no technical claim that any member is human; the design makes accountability for who let whom in visible. |
| Data processed | Account and inviter relation (public on each profile and in the full user tree), moderation log (public), the usual account data of a web forum. No biometric, government ID or likeness processing. Account email is held privately by the site. |
| Operator | Lobsters, https://lobste.rs/about, administered by Peter Bhat Harkins ("pushcx") with named moderators. Not operated by realpeopleonly. |
| Licence and provenance | The site's code is published under the 3-clause BSD licence at https://github.com/lobsters/lobsters and is used by sister sites. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). The about page and repository read and verified to resolve on 2026-12-23. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | **What it does and does not do.** The about page states the purpose plainly: "Invitations are used as a mechanism for spam-control, to slow registrations to a pace we can acculturate." It is pacing and accountability, not a humanness check; an invited account can be operated by software, and the tree only records who vouched. **Whom it excludes.** Anyone without a connection to an existing member, which concentrates membership around the existing members' networks and professions; there is a public chat channel for asking for an invitation but no guaranteed route. New members cannot invite, submit to new domains, flag, or use some tags for seventy days. **Cost to the person.** Finding an inviter, which may take days or never happen; being publicly linked to one's inviter indefinitely; no pseudonymity from the site's administrators. **Cost to the app.** Human moderation time and the willingness to publish every moderation act; the design does not scale to large open platforms without changing what it is. **Against the brief.** It is a design for a place, not a method for evidence about one action, so it cannot be scored by the release policy's step 4 metrics; what can be compared is spam and automation incidents per active member, which the site does not publish as a series. |

## Why it is here

The brief invites "an entirely different experience." This is a running, long-lived instance of the oldest answer to the human-only-space question: make admission social and make the record public, and accept the smaller, more homogeneous room that results. Registering it names that trade-off so later `space` entries are compared against something real.

## What to test next

- Catalogue two more `space` designs that trade differently (for example, paid admission with human moderation, and presence-timed posting), so the `space` row stops being a sample of one.
- From the public moderation log, count bans whose stated reason is automation or spam over a fixed window, with the active-member count for the same window, and record whether the design's own evidence is available. If the log does not make that countable, say so.
