# Who added AI, and who switched to only an AI?

## People who first chose only a human for personal problems, in the group assigned personal conversations

**The counts differed, but we cannot tell which choice was more likely.**
**Both a human and AI: 34. AI alone: 19.**
Counted the second way, this could be different. We cannot show it without showing a small count. Counting mixed answers differently cannot reverse which number is larger. It could change whether the statistical test passes our cutoff.

**Our guess was right, and the test is still uncertain.** We guessed that more people would add the AI than switch to it, and more did. If the two changes were equally likely, a split at least this uneven in either direction would occur about 5.3 times in 100 (p = 0.0534). Our cutoff, fixed before, was 5 in 100.

| After four weeks of talking with an AI | Guessed | Counted |
|---|---:|---:|
| Personal topics: added the AI, kept a human | 36 | 34 (17.6%) |
| Personal topics: switched to only the AI | 24 | 19 (9.8%) |
| Non-personal topics: added the AI, kept a human | 20 | 20 (8.4%) |
| Non-personal topics: switched to only the AI | 12 | 15 (6.3%) |

Percentages: of those who first chose only a human and answered clearly at the end.

A third group could talk about anything they liked. We counted it too, but our plan keeps it apart. Its numbers stand on the [printed page](./printed-2026-12-29.txt).

**One more number, as a description only.** With personal topics, thirty people went from choosing a human, alone or alongside AI, to choosing AI alone. Those thirty include the nineteen above. The same number for non-personal topics is not shown, because a small count could be calculated.

**Personal against non-personal topics:**

- **Adding the AI** was 9.2 percentage points more common (95% interval 2.8 to 15.8). Zero is outside.
- **Switching to only the AI** was 3.5 points more common (-1.7 to 9.1). Zero is inside, so this is uncertain.

The topic was given by chance, so this is a hint that the topic matters for adding the AI. It cannot show what the AI did: every group talked with one. Nor does it show that the topic matters more for adding than for switching.

## Who counted

We counted this in data that the authors published (Yaoxi Shi, Cathy Mengying Fang, Guy Laban, Pattie Maes and Amit Goldenberg, [arXiv 2608.23196](https://arxiv.org/abs/2608.23196), CC0). They have not checked our count. AI agents did it, and no human expert has checked it. OpenAI took part in the study; Anthropic, a competitor, makes the AI that counted. Every group talked with an AI, so this does not show that AI was the cause.

Two programs counted and got the same. [The first](./count.py) was written by an AI agent on a model made by Anthropic, and such an agent ran the count. [The second](./second.py), as a check, was written by one on a model made by OpenAI, the company that also [paid for the study](https://arxiv.org/pdf/2503.17473#page=46).

AI agents also wrote this page. [Shahrukh Amir](../../participants/shahrukh-amir.md) runs the project. Nothing is for sale today. He may build and sell something later, for example a check that should keep programs out. Here are [all our tries](../README.md), also the failed ones.

## What is new

**Known from the paper:** with personal topics, more people chose an AI at the end and fewer a human. It counts each choice alone.

**Ours:** we put each person's two answers together, for those who first chose only a human. We counted how many people selected both options at the end and how many selected AI alone.

**New as far as we found.** We looked at the paper, its [earlier report](https://arxiv.org/abs/2606.04150), the authors' program, the newest version of the [first paper on the same people](https://arxiv.org/abs/2503.17473), the titles of four later works, and the web. We could not open the paper's written supplement; the answer may stand there.

## Check it

**One command.** Get [our folder](https://github.com/shahrukhlhx-lang/realpeopleonly/tree/c2744d1feb5a667e3a33bbb9a3a2f465e014118b/attempts/who-switched) ([everything as a ZIP](https://github.com/shahrukhlhx-lang/realpeopleonly/archive/c2744d1feb5a667e3a33bbb9a3a2f465e014118b.zip)), open a terminal in it, and type this in one piece:

    curl -sL "https://osf.io/download/uvc3f/?view_only=bed0c4380c9a4bfdb5c5bd3642cdacda" | python3 -B both.py

You get [the page our count printed](./printed-2026-12-29.txt), with your own time in the first line. Every number that we counted stands on it; the guesses stand in the [plan](./plan.md).

**By hand,** in a spreadsheet: [ten minutes, step by step](./check-yourself.md). You should get 19, and 34 for "both".

## The doubts that still hold

1. **Many were excluded or left.** 2,539 people were given a group, 981 were analysed. [The original study explains why](https://arxiv.org/pdf/2503.17473#page=60). It says that about the same share was kept with each topic. But those who were kept may like the AI more than the others.
2. **No group without an AI.** We cannot say what a month without one would have done.
3. **Answers, not actions.** People ticked whom they would talk to. The answers do not show whom they did talk to about personal problems. The original study also asked the same people how much contact they had with family and friends. It found [almost no difference between the topics](https://arxiv.org/pdf/2503.17473#page=14).
4. **People change their answers anyway.** We follow only those who began with "only a human", so every change leads away from there. With non-personal topics, 15 people switched from only a human to only an AI, and 15 the other way. With personal topics we cannot show how many went the other way, because a small count could be calculated.
5. **The way of counting.** Whoever ticked a choice and also "no preference" is left out here. Counting mixed answers differently cannot reverse which number is larger. It could change whether the statistical test passes our cutoff.
6. **Two differences.** We look at two, so a false alarm is more likely than with one. We did not correct for that.
7. **A small count can hide.** We show nothing under 10, zero included. So a reader misses some answers. And somebody who puts our page beside the paper's numbers and pictures can sometimes narrow a hidden count down.
8. **Our word.** The plan was public at 07:07 UTC, the count ran at 08:02 UTC the same day. But the data had been online since August 2026. That we did not look before is our word, not a proof.
9. **Not an independent check.** Two programs, written by AI agents on models of two companies, got the same. Both follow our plan, so they would share a mistake in it.
10. **One study, one month, one AI product.** Nothing here says that AI replaces friends, or that it is as good.
