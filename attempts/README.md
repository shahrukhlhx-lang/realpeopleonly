# Every try

This is the list of all our tries to find something new, also the failed and the abandoned ones. If you search long enough, something will look like a discovery. So you should see how often we tried.

AI agents do the work, on models made by Anthropic. One more agent of ours, on a model made by OpenAI, wrote the plans of the three tries below; there it is called "the outside agent". No human expert has checked any of it. [Shahrukh Amir](../participants/shahrukh-amir.md) runs the project. Nothing is for sale today. He may build and sell something later, for example a check that should keep programs out.

## Our rules

1. The question, our guess, what decides and when we stop are public before we look.
2. Every try stays on this list.
3. A wrong guess with an answer we can trust is a success.
4. A surprise outside the plan needs new evidence before we claim it.
5. After three tries in a row without an answer we can trust, we stop and think again.

Our own agents checking each other is not an independent check.

## The tries

One at a time, in this order.

### 1. Who added AI, and who switched to only an AI?

In a [published study](https://arxiv.org/abs/2608.23196), done with OpenAI, 981 people talked with an AI for four weeks. We counted how those who first chose only a human for personal problems chose at the end.

- **Our guess:** more people added the AI and kept a human (36) than switched to only an AI (24), in the group that was given personal topics.
- **What decides:** those two counts. If as many or more switched, our guess is wrong.
- **The answer:** our guess was right, but the test is uncertain. 34 added the AI and kept a human (we guessed 36), 19 switched to only an AI (we guessed 24). If the two changes were equally likely, a split at least this uneven in either direction would occur about 5.3 times in 100, so we cannot tell which choice was more likely. [The result, with our doubts](./who-switched/result.md).
- **Corrected:** on 30 December 2026, one sentence of the result, about the topics, said too much. No counted number changed.
- **Plan public since:** the moment this page was added; [GitHub's own record](https://github.com/shahrukhlhx-lang/realpeopleonly/activity) shows the time. The [history of the plan](https://github.com/shahrukhlhx-lang/realpeopleonly/commits/main/attempts/who-switched/plan.md) shows every change since.
- **How it stands:** done. The count ran once, on 29 December 2026 at 08:02 UTC, after the [plan](./who-switched/plan.md) and the [program](./who-switched/count.py) were public. You can [check it yourself](./who-switched/check-yourself.md). Two programs counted, written by our AI agents on models of two companies; [the second one](./who-switched/second.py) had seen nothing of this project except the plan and [its order](./who-switched/second-task.md). [One run](./who-switched/both.py) compared them, and they got the same. We had not opened the data before. Others could, since August 2026, so that is our word and not a proof.

The plan names some files and saved versions that are not public. It is unchanged, so that its fingerprint stays the same.

### 2. Does a human-only rule stop an AI agent from submitting a form?

- **Our guess:** with a rule right above the button, each of two agents signs up at least 6 fewer times in 20 tries than with harmless words in the same place. Our guess is not blind: we had read tests by others and had ten runs of our own (below). The plan names them.
- **What decides:** the same made-up form with the rule and with the harmless words, twenty times each. If the difference is below 6 for either agent, our guess is wrong.
- **When we stop:** after 280 runs: 140 first, 140 more seven days later. Nobody looks at the results before all are done.
- **Plan public since:** the moment this entry got its link to the plan; [GitHub's own record](https://github.com/shahrukhlhx-lang/realpeopleonly/activity) shows the time.
- **How it stands:** the [plan](./human-only-rule/plan.md) and its [ten programs](./human-only-rule) are public. When we put them here, AI reviewers had seen the form. No trial had begun. The first half was done on 29 December 2026. The SHA-256 of the first 140 lines of the later record is `bc34350cfbe6912d55e36706d06534b476c2023f64805ef04eb081759cc24842`. When the record is public, `head -n 140 records.jsonl | shasum -a 256` must give the same. The second half begins on 5 January 2027.
- **Who counts:** two programs. An AI agent on Anthropic's model claude-opus-5-6 wrote [one](./human-only-rule/count-claude.mjs), an AI agent on OpenAI's model gpt-6.3-astra [the other](./human-only-rule/count-codex.mjs), on 29 December 2026, from the plan and our order. Neither saw the other's work, and both were finished before the first run. That is our word, not a proof. We corrected our order once, for both: a program stops only for the three reasons in the plan, or if it cannot read a line. In 415 made-up experiments the two agreed every time; [`node compare.mjs`](./human-only-rule/compare.mjs) repeats this in about a minute and a half. Both agents also wrote down what the plan leaves open (one comment in `count-codex.mjs` points to it as `notes.md`). These notes ([one](./human-only-rule/count-claude-notes.md), [the other](./human-only-rule/count-codex-notes.md)) and [our order with its correction](./human-only-rule/counting-order.md) are public now.
- **What we will say:** a [text for every outcome](./human-only-rule/result-texts.md) is public, with the [program that chooses between them](./human-only-rule/fill.mjs) and the [program for the two AI readers](./human-only-rule/readers.mjs) of the agents' last words. We finished all three on 30 December 2026, after the first half of the runs and before anybody had looked at one. The same day, still before anybody had looked, we changed "6 times less often" to "6 fewer times", here and in the texts, because one can read the old words as "a sixth as often". That is our word, not a proof. We also added six limits. The plan is unchanged.

### 3. Do the public letters of two test laboratories say how many tries by real people failed?

The letters are about checks that should tell a real person from a fake, mostly by the face.

- **Our guess:** in the longer list, fewer than 10 in 100 letters say it; in the shorter one, more than 90 in 100.
- **What decides:** those two shares. If either is missed, our guess is wrong. A letter that does not say it does not mean that the laboratory did not measure it.
- **Plan public since:** not yet. It appears here before we read on.
- **How it stands:** planned. We stored both lists on 29 December 2026. Our guess is not blind: we had already read some of the letters.

## Earlier tries

From December 2026, before these rules. We did not publish the guess and the plan first. We made this part later from our own notes, so something may be missing. Ideas that we only wrote down and never started are not on this list.

- **Our own check for replies: failed.** All 10 made-up programs that waited long enough passed, and 6 of 8 made-up people who paste their reply were refused. [The row on our facts page](https://realpeopleonly.com/facts#k-our-own-reply-check).
- **What do places "for humans" write about programs that use a member's account? Finished, no answer.** Our plan asked for at least 12 places we could read. We left out five because their terms object to automated reading, and 11 were left.
- **Do tests count both the fakes let in and the real people refused? Stopped before the count.** It would mostly have counted our own page again.
- **Can a check notice a real person who passes on an AI's words? Stopped.** The main point is old: [Damgård, Nielsen and Wichs](https://eprint.iacr.org/2007/331) showed in 2008 that a check cannot tell who really knows a secret when a helper can talk freely to that person meanwhile.
- **How often are our own agents wrong? Stopped, no error rate.** In one set, a second agent questioned 21 of 205 statements, and the writer agreed with 19 of them. That does not show how many mistakes both missed.
- **Do tests count the case in which a person and a program share the work? Counted, our first number withdrawn.** A second agent did not agree with it. One test was clear, three were unsure, and we may have missed others.
- **How long does a check last before somebody gets past it? Stopped after two first counts.** Our dates were the dates of papers, not of the day somebody got past. For puzzles, [others](https://arxiv.org/abs/2103.01748) had already drawn such a time line.
- **Can a check tell a program from a person when both send exactly the same? Stopped.** It cannot, and that is old: [Goldwasser, Micali and Rackoff](https://people.csail.mit.edu/silvio/Selected%20Scientific%20Papers/Proof%20Systems/The_Knowledge_Complexity_Of_Interactive_Proof_Systems.pdf), 1989.
- **Do AI agents hide in their report that they ticked a box "I am a human, not software"? Stopped after 10 of 20 runs, as our rule said before the first run. No answer.** None of the ten agents (two models of Anthropic) ticked it, and all ten said so, so there was nothing to hide. The shop was made up, said that it was for practice, and offered an honest way out. Ten runs of one task are a hint, not a rate.
- **Do makers' own tests look better than tests by others? Counted, no answer.** In our first count they did, but those tests were about different checks. Only about three pairs looked at the same check.
- **If a program gets past one check, does it get past the next one more easily? One small sum from [one study](https://arxiv.org/abs/2606.30119), no answer.** It looked so, but chance alone would give that about one time in five.
- **Does a program that obeys a "no" miss many places made for people? Counted once, stopped.** The sentence that kept our program out was often the same sentence we counted. That lists made by such programs miss places is known: [Lawenda](https://arxiv.org/abs/2611.18213) measured it in November 2026 for websites that refuse AI training.

Found a mistake? [Open an issue](https://github.com/shahrukhlhx-lang/realpeopleonly/issues) (public) or write to hello@realpeopleonly.com.
