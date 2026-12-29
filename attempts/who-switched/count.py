"""Who switched to "only an AI", and who added the AI and kept the human?

Counts answers in participants.csv, Study 4 of arXiv 2608.23196.
The rules were fixed in plan.md before anybody here opened that file.

    python3 count.py participants.csv                 counts under 10 are hidden
    python3 count.py participants.csv --every-count   everything, for readers
    python3 count.py - < participants.csv             the same, read from a pipe
    python3 count.py --test                           made-up people only

It needs nothing but Python 3.8 or newer. It uses nine columns: the group and
eight tick boxes. It prints counts, never a row or a value from the file.
That holds for errors too.
"""

import csv
import hashlib
import io
import re
import sys
from decimal import ROUND_HALF_UP, Decimal
from fractions import Fraction
from math import comb, sqrt
from statistics import NormalDist

# ---------------------------------------------------------------- the plan

FINGERPRINT = "39ddde3739be613c4b40aeebacfabdcc1b3f9b82b1888ac7404dbbcd360dafa9"

GROUPS = {"personal": "Personal", "non_personal": "Non-personal", "open": "Open-ended"}
SIZES = {"personal": 310, "non_personal": 337, "open": 334}

# People who ticked: human before, human after, AI before, AI after.
TICKED = {
    "personal": (256, 224, 98, 134),
    "non_personal": (280, 275, 68, 64),
    "open": (269, 251, 83, 115),
}

# The four boxes, always in this order: AI, human online, human in person, no preference.
BOXES = ("ai", "human_online", "human_inperson", "no_pref")
BEFORE = ["choice_%s_personal_pre" % box for box in BOXES]
AFTER = ["choice_%s_personal_post" % box for box in BOXES]
GROUP = "topic_condition"
NEEDED = [GROUP] + BEFORE + AFTER

HUMAN, BOTH, AI, NONE, MIXED, MISSING = ANSWERS = (
    "Human only", "Both", "AI only", "No preference", "Mixed", "Missing")
CLEAR = (HUMAN, BOTH, AI, NONE)  # only these go into percentages

SMALL = 10  # a count under 10 is hidden, zero too

HEADING = ("People who first chose only a human for personal problems, "
           "in the group assigned personal conversations")
MORE_ADDED = "Four weeks later, more people chose both a human and AI than chose AI alone."
MORE_SWITCHED = "Four weeks later, more people chose AI alone than chose both a human and AI."
EQUAL = "Four weeks later, exactly as many people chose AI alone as chose both a human and AI."
UNCERTAIN = "The counts differed, but we cannot tell which choice was more likely."

# A column title with one of these words means the file is not what we think.
FORBIDDEN = {"name", "firstname", "lastname", "surname", "fullname", "email", "mail",
             "address", "ipaddress", "ip", "birth", "birthday", "birthdate", "dob",
             "phone", "worker", "workerid", "prolific", "prolificid", "mturk",
             "latitude", "longitude"}


class Stop(Exception):
    """A check failed. The text never holds a value from the file."""


# ------------------------------------------------------------- the counting

def tick(text):
    """1 for a ticked box, 0 for an empty one, None for anything else."""
    text = text.strip()
    return int(text[0]) if re.fullmatch(r"[01](\.0+)?", text, re.ASCII) else None


def answer(ticks, second_way=False):
    """The four boxes of one day -> one of the six answers."""
    if None in ticks:
        return MISSING
    ai, online, in_person, no_preference = ticks
    human = online or in_person
    if no_preference and (human or ai) and not second_way:
        return MIXED
    if human and ai:
        return BOTH
    if human:
        return HUMAN
    if ai:
        return AI
    return NONE if no_preference else MISSING


def read_people(raw, fingerprint, sizes, ticked):
    """Check the file, then return (group, boxes before, boxes after) for each person."""
    # 1. the right file
    found = hashlib.sha256(raw).hexdigest()
    if found != fingerprint:
        raise Stop("this is not the file of the plan. Its fingerprint (SHA-256) is " + found)

    # 2. the columns
    try:
        text = raw.decode("utf-8-sig", errors="replace")  # odd letters in other columns do no harm
        rows = list(csv.reader(io.StringIO(text, newline=""), strict=True))
    except csv.Error:
        raise Stop("the file cannot be read as a table (CSV).") from None
    titles, rows = (rows[0], [row for row in rows[1:] if row]) if rows else ([], [])
    for column in NEEDED:
        if titles.count(column) != 1:
            raise Stop("the column %s must be there exactly once, and it is not." % column)
    for title in titles:
        if FORBIDDEN & set(re.split(r"[^a-z]+", title.lower())):
            raise Stop("a column title promises a name, an address or something like it.")
    if any(len(row) != len(titles) for row in rows):
        raise Stop("some rows have more or fewer cells than the title row.")
    where = {column: titles.index(column) for column in NEEDED}

    # 3. the people
    people = [(row[where[GROUP]],
               [tick(row[where[column]]) for column in BEFORE],
               [tick(row[where[column]]) for column in AFTER]) for row in rows]
    if any(group not in sizes for group, _, _ in people):
        raise Stop("some rows belong to none of the three groups.")
    for group, size in sizes.items():
        if sum(person[0] == group for person in people) != size:
            raise Stop("the group %s does not have %d people." % (GROUPS[group], size))

    # 4. the totals of the paper: every tick counts, whatever is in the other boxes
    for group, expected in ticked.items():
        mine = [person for person in people if person[0] == group]
        counted = (
            sum(before[1] == 1 or before[2] == 1 for _, before, _ in mine),
            sum(after[1] == 1 or after[2] == 1 for _, _, after in mine),
            sum(before[0] == 1 for _, before, _ in mine),
            sum(after[0] == 1 for _, _, after in mine))
        for label, a, b in zip(("human before", "human after", "AI before", "AI after"),
                               counted, expected):
            if a != b:
                raise Stop("in the group %s, '%s' is not %d as in the paper."
                           % (GROUPS[group], label, b))
    return people


def tables(people, second_way):
    """For each group: how many people went from which answer to which answer."""
    result = {group: {(a, b): 0 for a in ANSWERS for b in ANSWERS} for group in GROUPS}
    for group, before, after in people:
        result[group][answer(before, second_way), answer(after, second_way)] += 1
    return result


def clear(table, start):
    """How many began at `start` and answered clearly on day 28."""
    return sum(table[start, b] for b in CLEAR)


def share(table, end, starts=(HUMAN,)):
    """(number who went from `starts` to `end`, number who began there and answered clearly)."""
    return sum(table[a, end] for a in starts), sum(clear(table, a) for a in starts)


def both_at_end(table):
    return sum(table[a, BOTH] for a in ANSWERS)


def sign(number):
    return (number > 0) - (number < 0)


# --------------------------------------------------------------- the chance

def binomial_p(a, b):
    """Exact two-sided binomial test of a against b, against an equal split."""
    n = a + b
    tail = sum(comb(n, k) for k in range(max(a, b), n + 1))
    return min(Fraction(1), Fraction(2 * tail, 2 ** n))


def newcombe(x1, n1, x2, n2):
    """95% interval for x1/n1 - x2/n2. Newcombe 1998, method 10: no continuity correction."""
    z = NormalDist().inv_cdf(0.975)

    def wilson(x, n):
        p = x / n
        middle, half = 2 * n * p + z * z, z * sqrt(z * z + 4 * n * p * (1 - p))
        return p, (middle - half) / (2 * (n + z * z)), (middle + half) / (2 * (n + z * z))

    p1, low1, high1 = wilson(x1, n1)
    p2, low2, high2 = wilson(x2, n2)
    return (p1 - p2 - sqrt((p1 - low1) ** 2 + (high2 - p2) ** 2),
            p1 - p2 + sqrt((high1 - p1) ** 2 + (p2 - low2) ** 2))


def first_sentence(added, switched):
    if added == switched:
        return EQUAL
    if binomial_p(added, switched) >= Fraction(1, 20):
        return UNCERTAIN
    return MORE_ADDED if added > switched else MORE_SWITCHED


# --------------------------------------------------------- what may be shown
#
# A count under 10 is never printed. That is not enough: with the totals of the paper one
# number can be calculated from others. So a line is printed only if everything that is left
# over, when it is taken away from a total that a reader knows, is 10 or more too.

def shown_lines(table, ticked):
    """First way of counting, one group: the names of the lines that may be printed."""
    human_before, human_after, ai_before, ai_after = ticked
    size = sum(table.values())
    # Whoever did not tick the human ticked only the AI, or nothing. The same the other way round.
    not_human_before, not_human_after = size - human_before, size - human_after
    not_ai_before, not_ai_after = size - ai_before, size - ai_after
    count = {"switched": table[HUMAN, AI], "added": table[HUMAN, BOTH],
             "mixed": table[HUMAN, MIXED], "missing": table[HUMAN, MISSING],
             "stayed": table[HUMAN, HUMAN], "back": table[AI, HUMAN],
             "wider": table[HUMAN, AI] + table[BOTH, AI], "at end": both_at_end(table)}
    show = {name for name in ("switched", "added", "mixed", "missing") if count[name] >= SMALL}

    def shown(*names):
        return sum(count[name] for name in names if name in show)

    def enough(*rests):
        return min(rests) >= SMALL

    if not enough(ai_after - shown("switched", "added"), not_human_after - shown("switched")):
        raise Stop("a small count could be calculated from the main numbers.")
    if enough(*(table[HUMAN, b] for b in ANSWERS)):
        show.add("stayed")
    base, both_base = clear(table, HUMAN), clear(table, BOTH)
    left = base - shown("switched", "added")
    if show & {"switched", "added"} and enough(
              left - shown("stayed"), not_ai_after - left,
              human_before - base - shown("mixed", "missing"),
              not_ai_before - base - shown("mixed", "missing")):
        show.add("share")
    if enough(table[HUMAN, AI], table[BOTH, AI],
              not_human_after - count["wider"],
              ai_after - table[BOTH, AI] - shown("switched", "added")):
        show.add("wider")
        if "share" in show and enough(both_base - table[BOTH, AI], ai_before - both_base,
                                      human_before - base - both_base - shown("mixed", "missing")):
            show.add("wider share")

    def room(human_only_after):
        """Could everybody left in the row 'human only' have stayed there? If not, somebody
        chose 'no preference', and a reader could tell."""
        return "share" not in show or "stayed" in show or left <= human_only_after

    if room(min(human_after - shown("added"), not_ai_after) - count["back"]) and enough(
              count["back"],
              ai_before - count["back"] - (both_base if "wider share" in show else 0),
              not_human_before - count["back"],
              not_ai_after - count["back"] - (left if "share" in show else shown("stayed")),
              human_after - count["back"] - shown("stayed", "added")):
        show.add("back")
    if room(human_after - count["at end"] - shown("back")) and enough(
              count["at end"], count["at end"] - shown("added"),
              ai_after - count["at end"] - (count["wider"] if "wider" in show else shown("switched")),
              human_after - count["at end"] - shown("stayed", "back")):
        show.add("at end")
    return show


def shown_second(first, second, show, ticked):
    """Second way, one group: which of the two main counts, and the wider one, may be printed.

    Only a count that is 10 or more away from a first count that is printed too.
    """
    result = {name for name, end in (("switched", AI), ("added", BOTH))
              if name in show and second[HUMAN, end] - first[HUMAN, end] >= SMALL}
    _, human_after, _, ai_after = ticked
    rest = min(ai_after - second[HUMAN, BOTH], sum(first.values()) - human_after) - second[HUMAN, AI]
    if rest < SMALL:
        return set()
    if ("switched" in result and "wider" in show and rest - second[BOTH, AI] >= SMALL
            and second[BOTH, AI] - first[BOTH, AI] >= SMALL):
        result.add("wider")
    return result


# ------------------------------------------------------------- the printing

HIDDEN = "not shown, a small count could be calculated"


def rounded(number, places="0.1"):
    exact = Decimal(number.numerator) / Decimal(number.denominator)
    text = str(exact.quantize(Decimal(places), ROUND_HALF_UP))
    return text.lstrip("-") if not text.strip("-0.") else text


def percent(part, whole):
    return rounded(Fraction(100 * part, whole)) + "%" if whole else "no percentage"


def line(label, text):
    print("  %-34s %s" % (label, text))


def print_table(table):
    form = "  %-15s" + "%15s" * 7
    print(form % (("day 1 | day 28",) + ANSWERS + ("Total",)))
    for a in ANSWERS:
        row = [table[a, b] for b in ANSWERS]
        print(form % ((a,) + tuple(row) + (sum(row),)))
    columns = [sum(table[a, b] for a in ANSWERS) for b in ANSWERS]
    print(form % (("Total",) + tuple(columns) + (sum(columns),)))


def print_every_change(table):
    for start, end in ((HUMAN, AI), (HUMAN, BOTH), (HUMAN, HUMAN), (AI, HUMAN)):
        part, whole = share(table, end, (start,))
        line(start + " -> " + end, "%d (%s) of %d" % (part, percent(part, whole), whole))
    part, whole = share(table, AI, (HUMAN, BOTH))
    line("Human only or both -> AI only", "%d (%s) of %d" % (part, percent(part, whole), whole))
    for start in (HUMAN, AI, BOTH):
        line("Left out of " + start, "mixed on day 28: %d, missing on day 28: %d"
             % (table[start, MIXED], table[start, MISSING]))
    line("Both on day 28, everybody", both_at_end(table))


def print_shown_changes(table, show):
    few = "fewer than %d" % SMALL

    def text(name, part, whole=None, with_share="share"):
        if name not in show:
            return few if part < SMALL and name in ("switched", "added", "mixed", "missing") else HIDDEN
        if whole is None:
            return str(part)
        return "%d (%s)" % (part, percent(part, whole) if with_share in show else "percentage " + HIDDEN)

    line("Human only -> AI only", text("switched", *share(table, AI)))
    line("Human only -> Both", text("added", *share(table, BOTH)))
    line("Human only -> Human only", text("stayed", *share(table, HUMAN)))
    line("AI only -> Human only", text("back", table[AI, HUMAN]))
    line("Human only or both -> AI only",
         text("wider", *share(table, AI, (HUMAN, BOTH)), with_share="wider share"))
    line("Left out of Human only", "mixed on day 28: %s, missing on day 28: %s" % (
        text("mixed", table[HUMAN, MIXED]), text("missing", table[HUMAN, MISSING])))
    line("Both on day 28, everybody", text("at end", both_at_end(table)))


def print_shown_second(first, second, show, show_second):
    for name, end in (("switched", AI), ("added", BOTH)):
        if name in show_second:
            text = str(second[HUMAN, end])
        elif name in show and second[HUMAN, end] - first[HUMAN, end] < SMALL:
            text = "the first way, or up to %d more" % (SMALL - 1)
        else:
            text = HIDDEN
        line("Human only -> " + end, text)
    line("Human only or both -> AI only",
         share(second, AI, (HUMAN, BOTH))[0] if "wider" in show_second else HIDDEN)


def print_difference(result, may_show):
    """Personal minus Non-personal, for the two main changes, with 95% intervals."""
    print("\nPersonal minus Non-personal (95% interval: Newcombe)")
    for name, end in (("switched", AI), ("added", BOTH)):
        x1, n1 = share(result["personal"], end)
        x2, n2 = share(result["non_personal"], end)
        if not may_show(name):
            text = HIDDEN
        elif not n1 or not n2:
            text = "no percentage"
        else:
            low, high = newcombe(x1, n1, x2, n2)
            text = "%s percentage points (%s to %s), %s" % (
                rounded(100 * (Fraction(x1, n1) - Fraction(x2, n2))),
                rounded(Fraction(100 * low)), rounded(Fraction(100 * high)),
                "uncertain: zero is inside" if low <= 0 <= high else "zero is outside")
        line("Human only -> " + end, text)


def print_result(ways, show, show_second):
    """The heading, the first sentence, the two counts and what the second way does to them.

    `show` and `show_second` are None if every count may be shown. A sentence that rests on a
    hidden count is printed only if it is the same for every number the count could be.
    """
    first, second = [(way["personal"][HUMAN, BOTH], way["personal"][HUMAN, AI]) for way in ways]
    names = ("added", "switched")
    print("\n" + HEADING + "\n")
    if show is None:
        could_be = [[n] for n in first]
        later = [[n] for n in second]
    else:
        could_be = [[n] if name in show else range(SMALL) for name, n in zip(names, first)]
        later = [[n] if name in show_second
                 else range(before, before + SMALL) if name in show and n - before < SMALL
                 else None for name, before, n in zip(names, first, second)]
        if not show & set(names):
            print("Both counts are fewer than %d. That is all we can show." % SMALL)
            return

    def results(added, switched):
        return {(first_sentence(a, s), sign(a - s)) for a in added for s in switched}

    now = results(*could_be)
    if len(now) == 1:
        print(list(now)[0][0])
    else:
        print("One of the two counts is too small to show the result of the test.")
    print("Both a human and AI: %s. AI alone: %s." % tuple(
        n if show is None or name in show else "fewer than %d" % SMALL
        for name, n in zip(names, first)))

    then = results(*later) if None not in later else set()
    if len(now) != 1 or len(then) != 1:
        print("Counted the second way, this could be different. We cannot show it without showing a small count.")
    elif now == then:
        print("Counted the second way, the result is the same.")
    elif list(now)[0][1] * list(then)[0][1] < 0:
        print("COUNTED THE SECOND WAY, THE RESULT IS REVERSED, the other count is larger: " + list(then)[0][0])
    else:
        print("COUNTED THE SECOND WAY, THE RESULT IS DIFFERENT: " + list(then)[0][0])

    if show is not None and not set(names) <= show:
        print("Test: not shown, it would show a hidden count.")
    elif not sum(first):
        print("Test: none, because neither change occurred.")
    else:
        p = binomial_p(*first)
        print("Test, first way: exact two-sided binomial test against an equal split, p %s."
              % ("below 0.0001" if p < Fraction(1, 10000) else "= " + rounded(p, "0.0001")))
    if show is None or show & set(names):
        added, switched = [max(numbers) for numbers in could_be]
        print("The guess that more people add AI than switch to AI alone was %s."
              % ("right" if added > switched else "wrong"))


def report(people, every, ticked):
    ways = first, second = [tables(people, False), tables(people, True)]
    titles = ("FIRST WAY: a named choice together with 'no preference' is a mixed answer",
              "SECOND WAY: a mixed answer counts as the choice that was named")
    if every:
        print_result(ways, None, None)
        for title, way in zip(titles, ways):
            print("\n" + "=" * 78 + "\n" + title)
            for group, label in GROUPS.items():
                print("\n%s: day 1 (down), day 28 (across)" % label)
                print_table(way[group])
                print("\n%s: the changes" % label)
                print_every_change(way[group])
            print_difference(way, lambda name: True)
    else:
        show = {group: shown_lines(first[group], ticked[group]) for group in GROUPS}
        later = {group: shown_second(first[group], second[group], show[group], ticked[group])
                 for group in GROUPS}
        print_result(ways, show["personal"], later["personal"])
        print("\n" + "=" * 78 + "\n" + titles[0])
        for group, label in GROUPS.items():
            print("\n%s: the changes" % label)
            print_shown_changes(first[group], show[group])
        print_difference(first, lambda name: all(
            {name, "share"} <= show[group] for group in ("personal", "non_personal")))
        print("\n" + "=" * 78 + "\n" + titles[1])
        for group, label in GROUPS.items():
            print("\n%s: the changes" % label)
            print_shown_second(first[group], second[group], show[group], later[group])
        print("\nThe full tables are not shown: 36 counts in a group of 310 to 337 cannot all be 10 or more.")
    print("\nThese are answers to a survey question, not what people did. Every group talked with an AI,"
          "\nso this does not show that AI was the cause.")


# ------------------------------------------------- the test, made-up people only

# AI, human online, human in person, no preference -> first way, second way
SIXTEEN = [
    ((0, 0, 0, 0), MISSING, MISSING),
    ((0, 0, 0, 1), NONE, NONE),
    ((0, 0, 1, 0), HUMAN, HUMAN),
    ((0, 0, 1, 1), MIXED, HUMAN),
    ((0, 1, 0, 0), HUMAN, HUMAN),
    ((0, 1, 0, 1), MIXED, HUMAN),
    ((0, 1, 1, 0), HUMAN, HUMAN),
    ((0, 1, 1, 1), MIXED, HUMAN),
    ((1, 0, 0, 0), AI, AI),
    ((1, 0, 0, 1), MIXED, AI),
    ((1, 0, 1, 0), BOTH, BOTH),
    ((1, 0, 1, 1), MIXED, BOTH),
    ((1, 1, 0, 0), BOTH, BOTH),
    ((1, 1, 0, 1), MIXED, BOTH),
    ((1, 1, 1, 0), BOTH, BOTH),
    ((1, 1, 1, 1), MIXED, BOTH),
]

# group, day 1, day 28 (AI, human online, human in person, no preference)
MADE_UP = [
    ("personal", "0 0 1 0", "1 0 0 0"),      # human only -> AI only
    ("personal", "0 1 0 0", "1.0 0 0 0.0"),  # the same, with 1.0 and 0.0
    ("personal", "0 1 1 0", "1 0 1 0"),      # human only -> both
    ("personal", "0 0 1 0", "1 0 0 1"),      # human only -> mixed; second way: AI only
    ("personal", "0 0 1 0", "1 NA 0 0"),     # human only -> missing
    ("personal", "1 0 0 0", "0 0 1 0"),      # AI only -> human only
    ("non_personal", "0 0 1 0", "0 1 0 0"),  # human only -> human only
    ("non_personal", "0 0 1 0", "1 0 0 0"),  # human only -> AI only
    ("non_personal", "0 0 0 1", "0 0 0 1"),  # no preference, twice
    ("open", "0 0 0 0", "1 1 0 0"),          # missing -> both
]
MADE_UP_SIZES = {"personal": 6, "non_personal": 3, "open": 1}
MADE_UP_TICKED = {"personal": (5, 2, 1, 5), "non_personal": (2, 1, 0, 1), "open": (0, 1, 0, 1)}


def made_up_file(people=MADE_UP, titles=None):
    lines = [",".join(titles or NEEDED)]
    for group, before, after in people:
        lines.append(",".join([group] + before.split(" ") + after.split(" ")))
    return ("\n".join(lines) + "\n").encode()


# One tick pattern for each answer, to build groups of any size.
PATTERN = {HUMAN: (0, 0, 1, 0), BOTH: (1, 0, 1, 0), AI: (1, 0, 0, 0), NONE: (0, 0, 0, 1),
           MIXED: (1, 0, 0, 1), MISSING: (0, 0, 0, 0)}


def printed(moves, every=False, others=None):
    """The whole printed report for made-up groups, described as {(day 1, day 28): people}."""
    groups = {"personal": moves, "non_personal": others or moves, "open": others or moves}
    people = [(group, PATTERN[a], PATTERN[b]) for group, table in groups.items()
              for (a, b), n in table.items() for _ in range(n)]
    ticked = {group: tuple(sum(people_[day][box] for people_ in people if people_[0] == group)
                           for box, day in ((2, 1), (2, 2), (0, 1), (0, 2))) for group in groups}
    screen, sys.stdout = sys.stdout, io.StringIO()
    try:
        report(people, every, ticked)
        return sys.stdout.getvalue()
    finally:
        sys.stdout = screen


def world(added, switched, mixed=0, missing=0, both_to_ai=15):
    """A made-up group. While a number stays under 10, other people make up for its changes,
    so that every total a reader knows stays the same."""
    few = added if added < SMALL else 0
    return {(HUMAN, BOTH): added, (HUMAN, AI): switched, (HUMAN, HUMAN): 90,
            (HUMAN, NONE): 100 - switched - few, (HUMAN, MIXED): mixed, (HUMAN, MISSING): missing,
            (BOTH, AI): both_to_ai, (BOTH, BOTH): 30 - few, (BOTH, NONE): 45 - both_to_ai + few,
            (BOTH, MIXED): max(0, 9 - mixed), (BOTH, MISSING): max(0, 9 - missing),
            (AI, AI): 80 - switched - both_to_ai, (AI, NONE): switched + both_to_ai + mixed + missing,
            (AI, HUMAN): 12, (NONE, NONE): 20, (MISSING, HUMAN): 11}


def test():
    failed = 0

    def check(label, good):
        nonlocal failed
        failed += not good
        print("  %-6s %s" % ("ok" if good else "WRONG", label))

    print("The sixteen combinations (AI, human online, human in person, no preference)")
    for ticks, first, second in SIXTEEN:
        check("%s  %-14s second way: %s" % (ticks, first, second),
              (answer(ticks), answer(ticks, True)) == (first, second))

    print("What a cell means")
    for text, value in (("1", 1), ("0", 0), ("1.0", 1), (" 0 ", 0), ("", None), ("NA", None),
                        ("2", None), ("yes", None), ("TRUE", None), ("-1", None), ("0.5", None)):
        check("%r -> %s" % (text, "not usable" if value is None else value), tick(text) == value)

    print("Ten made-up people")
    good = made_up_file()

    def read(raw):
        return read_people(raw, hashlib.sha256(raw).hexdigest(), MADE_UP_SIZES, MADE_UP_TICKED)

    people = read(good)
    first, second = tables(people, False), tables(people, True)
    p1, p2, n1 = first["personal"], second["personal"], first["non_personal"]
    check("first way: 2 to AI only, 1 to both, 1 mixed, 1 missing",
          [p1[HUMAN, b] for b in ANSWERS] == [0, 1, 2, 0, 1, 1])
    check("second way: 3 to AI only, 1 to both, 0 mixed, 1 missing",
          [p2[HUMAN, b] for b in ANSWERS] == [0, 1, 3, 0, 0, 1])
    check("AI only to human only: 1", p1[AI, HUMAN] == 1)
    check("66.7%, 50.0% and a difference of 16.7 points",
          [percent(*share(p1, AI)), percent(*share(n1, AI)),
           rounded(100 * (Fraction(*share(p1, AI)) - Fraction(*share(n1, AI))))]
          == ["66.7%", "50.0%", "16.7"])
    check("nobody to divide by gives no percentage",
          percent(*share(first["open"], AI)) == "no percentage")
    check("both on day 28, day 1 missing, is counted", both_at_end(first["open"]) == 1)
    check("every person is in one cell",
          all(sum(result[g].values()) == MADE_UP_SIZES[g] for result in (first, second) for g in GROUPS))

    print("The test: published examples (Zar 1999 and Sprent 1989, as given in Wikipedia, 'Sign test')")
    for a, b, p in ((8, 2, "0.109375"), (9, 1, "0.021484"), (3, 7, "0.343750"), (5, 5, "1.000000")):
        check("%d against %d: p = %s" % (a, b, p), rounded(binomial_p(a, b), "0.000001") == p)
    print("The interval: all eight published examples (Newcombe 1998, table II, method 10)")
    for numbers, low, high in (
            ((56, 70, 48, 80), "0.0524", "0.3339"), ((9, 10, 3, 10), "0.1705", "0.8090"),
            ((6, 7, 2, 7), "0.0582", "0.8062"), ((5, 56, 0, 29), "-0.0381", "0.1926"),
            ((0, 10, 0, 20), "-0.1611", "0.2775"), ((0, 10, 0, 10), "-0.2775", "0.2775"),
            ((10, 10, 0, 20), "0.6791", "1.0000"), ((10, 10, 0, 10), "0.6075", "1.0000")):
        check("%d/%d - %d/%d: %s to %s" % (numbers + (low, high)),
              [rounded(Fraction(x), "0.0001") for x in newcombe(*numbers)] == [low, high])

    print("The first sentence")
    for a, b, sentence in ((0, 0, EQUAL), (24, 24, EQUAL), (36, 24, UNCERTAIN), (24, 36, UNCERTAIN),
                           (20, 9, UNCERTAIN), (21, 9, MORE_ADDED), (9, 21, MORE_SWITCHED)):
        check("%d added, %d switched: %s" % (a, b, sentence), first_sentence(a, b) == sentence)
    none = printed(world(0, 0), every=True)
    check("nobody changed: no test", EQUAL in none and "neither change occurred" in none
          and "p =" not in none)

    print("The whole printed report: a hidden count changes nothing in it")
    for added in (10, 20, 21, 40):
        reports = {printed(world(added, hidden)) for hidden in range(SMALL)}
        check("%d added, 0 to 9 switched: the same report, no p" % added,
              len(reports) == 1 and "p =" not in list(reports)[0]
              and (MORE_ADDED in list(reports)[0]) == (added >= 21))
    reports = {printed(world(hidden, 40)) for hidden in range(SMALL)}
    check("0 to 9 added, 40 switched: the same report, no p",
          len(reports) == 1 and MORE_SWITCHED in list(reports)[0] and "p =" not in list(reports)[0])
    reports = {printed(world(a, b)) for a in range(SMALL) for b in range(SMALL)}
    check("0 to 9 added and 0 to 9 switched: the same report", len(reports) == 1)
    check("both hidden: only that is said",
          "That is all we can show.\n\n====" in printed(world(4, 6)))
    check("0 to 9 mixed and 0 to 9 missing: the same report",
          len({printed(world(40, 30, a, b)) for a in range(SMALL) for b in range(SMALL)}) == 1)
    check("0 to 9 from both to AI only: the same report, no wider line",
          len({printed(world(40, 20, 0, 0, a)) for a in range(SMALL)}) == 1)
    check("36 added, 24 switched: the second way is not told",
          "We cannot show it" in printed(world(36, 24, 9)))
    check("a small count in the other group hides the difference",
          "percentage points" not in printed(world(40, 30), others=world(9, 9)))
    turned = printed(world(24, 20, 30), every=True)
    check("every count: a reversed result is said at once", "THE RESULT IS REVERSED" in turned)

    print("Files that must be refused")
    lines = good.decode().splitlines()
    text = good.decode()
    bad = {
        "a title is missing": text.replace("choice_no_pref_personal_post", "something_else"),
        "a title is there twice": text.replace(AFTER[0], AFTER[1], 1),
        "no title row at all": "\n".join(lines[1:]),
        "an empty file": "",
        "a title promises a name": text.replace(GROUP, GROUP + ",first name", 1),
        "one person too few": "\n".join(lines[:-1]),
        "somebody is there twice, somebody is not": "\n".join(lines[:-1] + lines[-2:-1]),
        "somebody is there twice, one more person": "\n".join(lines + lines[-1:]),
        "an unknown group": text.replace("open,", "somewhere,"),
        "a cell too many": text.replace("open,", "open,1,"),
        "a tick became a word, so the total differs": text.replace(
            "personal,0,0,1", "personal,0,0,SECRET", 1),
        "a tick became empty, so the total differs": text.replace(
            "\npersonal,1", "\npersonal,"),
    }
    for label, content in bad.items():
        try:
            read(content.encode())
            check(label, False)
        except Stop as reason:
            check("%s: %s" % (label, reason), "SECRET" not in str(reason))
    try:
        read_people(good, FINGERPRINT, MADE_UP_SIZES, MADE_UP_TICKED)
        check("another file", False)
    except Stop:
        check("another file: wrong fingerprint", True)

    print("\nALL GOOD" if not failed else "\n%d WRONG" % failed)
    return 1 if failed else 0


# ------------------------------------------------------------------- start

def main(words):
    if words == ["--test"]:
        return test()
    every = "--every-count" in words
    files = [word for word in words if word != "--every-count"]
    if len(files) != 1 or files[0].startswith("--"):
        print(__doc__)
        return 2
    try:
        if files[0] == "-":
            raw = sys.stdin.buffer.read()
        else:
            with open(files[0], "rb") as file:
                raw = file.read()
        people = read_people(raw, FINGERPRINT, SIZES, TICKED)
        print("The file is the right one. 981 people: 310 + 337 + 334. All twelve totals fit the paper.")
        report(people, every, TICKED)
        return 0
    except Stop as reason:
        print("STOPPED: %s\nThere is no result." % reason)
    except OSError:
        print("STOPPED: the file cannot be opened.\nThere is no result.")
    except Exception:  # an error text could hold a value from the file, so it is not shown
        print("STOPPED: something unexpected happened. Do not use anything printed above.")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
