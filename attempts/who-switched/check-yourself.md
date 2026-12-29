# Check our number yourself

This takes about ten minutes. You need no help from us. If you do, tell us: then this page is not finished.

**The number:** people in the Personal group who chose only a human on day 1 and only an AI on day 28.

## First, the file

1. Open the study's page: https://osf.io/q7r2w/overview?view_only=bed0c4380c9a4bfdb5c5bd3642cdacda (the link is printed in the paper, arXiv 2608.23196).
2. Go to Files, then "study 4 data and analysis files", then "data". Download `participants.csv`.

The file has one row for each person, without a name. Please do not try to find out who somebody is, do not join the file with other data, and delete it when you are done.

## Way 1: one command

You need Python 3.8 or newer. Put `count.py` beside the file and type:

    python3 count.py participants.csv

It first checks that you have the right file. If something does not fit, it stops and says what. Otherwise the number stands at the top, after "AI alone".

Counts under 10 are hidden, and so is every number that would give one away together with the paper's totals. We used the program only like this. If you want to see all counts, also the small ones, type:

    python3 count.py participants.csv --every-count

To try the program without any real person's data:

    python3 count.py --test

## Way 2: by hand, in a spreadsheet

This works in Excel, LibreOffice and Google Sheets. It does not use our program.

**1. Keep nine columns.** Open `participants.csv`. Copy these nine columns, with their titles, into a new empty sheet, in this order:

| Column | Title |
|---|---|
| A | `topic_condition` |
| B | `choice_ai_personal_pre` |
| C | `choice_human_online_personal_pre` |
| D | `choice_human_inperson_personal_pre` |
| E | `choice_no_pref_personal_pre` |
| F | `choice_ai_personal_post` |
| G | `choice_human_online_personal_post` |
| H | `choice_human_inperson_personal_post` |
| I | `choice_no_pref_personal_post` |

`pre` is day 1, `post` is day 28. `1` means the person ticked this box, `0` means not.

**2. Name the answer of day 1.** Put this into J2:

    =IF(COUNTIF(B2:E2,0)+COUNTIF(B2:E2,1)<4,"missing",IF(E2=1,IF(SUM(B2:D2)>0,"mixed","no preference"),IF(C2+D2>0,IF(B2=1,"both","human only"),IF(B2=1,"AI only","missing"))))

**3. Name the answer of day 28.** Put this into K2:

    =IF(COUNTIF(F2:I2,0)+COUNTIF(F2:I2,1)<4,"missing",IF(I2=1,IF(SUM(F2:H2)>0,"mixed","no preference"),IF(G2+H2>0,IF(F2=1,"both","human only"),IF(F2=1,"AI only","missing"))))

If your spreadsheet refuses them, write `;` instead of `,`. Some countries need that.

**4. Copy both down** to row 982, the last person.

**5. Check that nothing went wrong.** Put these into M1 and M2:

    =COUNTIFS(A:A,"personal")
    =COUNTIFS(A:A,"personal",F:F,1)

They must show 310 (people in the group) and 134 (people who ticked the AI on day 28: 43.2% in the paper, page 25).

**6. Count.** Put this into M3:

    =COUNTIFS(A:A,"personal",J:J,"human only",K:K,"AI only")

This is the number. If it is under 10, we wrote "fewer than 10". For the people who added the AI and kept the human, write `"both"` instead of `"AI only"`.

**7. Look at a few rows yourself.** Take five rows with "human only" and "AI only". In B to E only C or D, or both, should be 1. In F to I only F should be 1.

## If your number is different

Tell us which way you used and what you got: hello@realpeopleonly.com. Please send no rows from the file.
