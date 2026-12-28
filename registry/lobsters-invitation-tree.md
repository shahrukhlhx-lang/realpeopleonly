# Registry entry · Lobsters invitation tree

| Field | Value |
|---|---|
| Slug | `lobsters-invitation-tree` |
| Claim type | `space`. A design for a discussion site in which every member was invited by an existing member, the invitation tree is public, every moderator action is public, and new members are restricted for their first seventy days. The site makes no technical claim that any member is human; the design makes accountability for who let whom in visible. |
| Data processed | Account and inviter relation ("The full user tree is public and each user's profile shows who invited them" [1]), moderation log (public [2]), the usual account data of a web forum. No biometric, government ID or likeness processing. Account email is held by the site; the about page describes the site's email hosting but not its retention [1]. |
| Operator | Lobsters, https://lobste.rs/about; "The administrator is Peter Bhat Harkins ("pushcx")" [1], with moderators whose "identities ... are public" [1]. Not operated by realpeopleonly. |
| Licence and provenance | The site's code is published under the 3-clause BSD licence at https://github.com/lobsters/lobsters and "It's been used to run sister sites" [3]. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). The about page and repository read and verified to resolve on 2026-12-23; sources re-read and dated 2026-12-24. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | Every sentence below is either a quotation from the pages in § Sources, read on the date given, or a statement about what those pages do not contain. **What it does and does not do.** The about page states the purpose: "Invitations are used as a mechanism for spam-control, to slow registrations to a pace we can acculturate (more below) and to encourage users to be nice, not to make the Lobsters userbase an elite club" [1], and the tree "provides some degree of accountability and helps identify voting rings" [1]. The page makes no claim that an invited account is operated by a person; "There's also no official vetting process for new users, each user is responsible for inviting people they believe will contribute positively" [1]. **Whom it excludes.** Anyone without an inviter. The page's own route for them: "if you can't find anyone you know in the invitation tree and didn't author something posted to the site, consider getting to know the community in the chat room" [1]; it promises no outcome. "Users are considered "new" for their first 70 days", and "New users can't send invites, submit links to domains we haven't seen submitted before, flag stories and comments, suggest edits to story titles and tags, resubmit links that have been seen before, or use tags for meta discussions or that are prone to off-topic stories" [1]. The pages read publish no figure for how many people ask for an invitation and do not receive one. **Cost to the person.** Finding an inviter, with no stated time bound; being publicly linked to one's inviter for as long as the profile exists [1]; the about page does not describe pseudonymity from the site's administrators. **Cost to the app.** Human moderation with every action published: "All moderator actions on this site are visible to everyone and the identities of those moderators are public" [1]; the moderation log is a paginated page with the moderator, the item, the action and the reason [2]. The pages read describe one site and do not say how the design behaves at a larger scale. **Against the brief.** It is a design for a place, not a method for evidence about one action, so it cannot be scored by the release policy's step 4 metrics. What could be compared is spam and automation incidents per active member; the moderation log [2] records individual actions with reasons and the pages read publish no such series. |

## Sources

Read again on 2026-12-25 (first read 2026-12-23); the quotation marks in the table are verbatim from these pages.

1. Lobsters, "About" (invitation tree, new-user restrictions, chat room, transparency policy, administrator). https://lobste.rs/about
2. Lobsters, "Moderation Log" (public, paginated; filter by moderator and by stories, comments, tags, users, origins, categories). https://lobste.rs/moderations
3. lobsters/lobsters, README and LICENSE (3-clause BSD; sister sites). https://github.com/lobsters/lobsters

## Why it is here

The brief invites "an entirely different experience." This is a running, long-lived instance of the oldest answer to the human-only-space question: make admission social and make the record public, and accept the smaller room that results. Registering it names that trade-off so later `space` entries are compared against something real.

## What to test next

- Two further `space` designs that trade differently are registered beside this one: `mastodon-approval-registration` (admission by a human reading an application) and `hacker-news-karma-gates` (open admission, privileges earned by karma, no public moderation log). Compare the three on the same questions: who admits, what the newcomer cannot do, and what record the public can read.
- From the public moderation log [2], count actions whose stated reason is automation or spam over a fixed window, with the active-member count for the same window, and record whether the design's own evidence is available. The log is paginated with no export on the pages read; say so if that makes the count impractical.
