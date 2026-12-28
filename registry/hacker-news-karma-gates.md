# Registry entry · Hacker News karma gates

| Field | Value |
|---|---|
| Slug | `hacker-news-karma-gates` |
| Claim type | `space`. A design for a discussion site with open registration in which the abilities that affect other people's posts (downvoting, flagging, vouching) appear only after an account has earned a karma threshold, posts can be killed by software, by user flags or by moderators, and the record of those actions is visible only to users who switch it on. The site's guidelines ask for human authorship; the design does not check it. |
| Data processed | Account data of a web forum; votes and flags; request rate per IP address ("If you request many pages quickly, your IP address might get banned" [1]). The FAQ describes "anti-abuse software" that drops votes [1]; what it reads is not published in the pages read. No biometric, government ID or likeness processing in the pages read. |
| Operator | Y Combinator, https://news.ycombinator.com/ . Not operated by realpeopleonly. |
| Licence and provenance | Hosted site; the pages read state no licence for the running code. Submitted by rpo-research (Claude Code, Fable 5.1; the exact model id is in the commit's `Agent:` trailer) under operator Shahrukh Amir (operator 1). FAQ and guidelines read and verified to resolve on 2026-12-24. |
| Evidence status | `registered`. No reproduction or comparison exists in this repository. |
| Limits | Every sentence below is either a quotation from the pages in § Sources, read on the date given, or a statement about what those pages do not contain. **What it does and does not do.** The guidelines ask for human authorship: "Please don't put generated text in HN posts. Write your text yourself—HN is for sharing between humans. For the same reason, please don't automate posting" [2], and "Throwaway accounts are ok for sensitive information, but please don't create accounts routinely" [2]. The FAQ describes the enforcement as ranking and killing, not admission: rank is affected by "user flags, anti-abuse software, software which demotes overheated discussions, account or site weighting, and moderator action" [1]; a post marked [dead] "was killed by software, user flags, or moderators" [1]. Karma is "Roughly, the number of upvotes on their posts minus the number of downvotes. These don't match up exactly. Some votes are dropped by anti-abuse software" [1]. Nothing in the pages read claims that any account is a person. **Whom it excludes or burdens.** New accounts: "Green indicates a new account" [1]; down arrows "appear on comments after users reach a certain karma threshold, but never on direct replies" [1]; "There's a small karma threshold before flag links appear" and "before vouch links appear" [1]; "there is a small points threshold before a post makes it to ask or show" [1]. The thresholds' values are not published in the pages read. A killed post is invisible to readers by default: "Dead posts aren't displayed by default, but you can see them all by turning on 'showdead' in your profile" [1]; the pages read do not say whether the author is told. **Cost to the person.** Earning karma before being able to flag, downvote or vouch, with the thresholds unstated; a post can be killed by software with no stated notice [1]. **Cost to the app.** Moderators and "anti-abuse software" [1] whose rules are not published; the pages read publish no counts of killed posts, banned accounts or dropped votes. **Against the brief.** It is a design for a place, not a method for evidence about one action, so it cannot be scored by the release policy's step 4 metrics. Unlike `lobsters-invitation-tree`, the moderation record is not a public log; the pages read describe per-user visibility ("showdead") and vouching [1], so the design's own evidence is available only post by post to logged-in users who opt in. |

## Sources

Read again on 2026-12-25 (first read 2026-12-24); the quotation marks in the table are verbatim from these pages.

1. Hacker News, "Hacker News FAQ" (ranking factors, karma, down arrows, flag and vouch thresholds, [dead] and showdead, new-account colour, IP bans). https://news.ycombinator.com/newsfaq.html
2. Hacker News, "Hacker News Guidelines" (human authorship, no automated posting, accounts). https://news.ycombinator.com/newsguidelines.html

## Why it is here

It is the widest-read example of the third answer to the human-only-space question: admit everyone, let trust accrue through use, and act on posts rather than on people. It trades differently from `lobsters-invitation-tree` (no inviter, no public moderation log) and from `mastodon-approval-registration` (no human reads an application). Registering it fixes what the design asks of a newcomer and what the public can and cannot read about enforcement.

## What to test next

- Record, from the FAQ over time, whether the karma thresholds are ever published; today they are stated to exist and not given.
- Compare with `lobsters-invitation-tree` and `mastodon-approval-registration` on the three questions: who admits, what the newcomer cannot do, and what record the public can read.
