"""One run, two programs, the same bytes.

    python3 both.py < participants.csv    where the file is: check-yourself.md
    python3 both.py --test                made-up people only

count.py was written by an AI agent on a model of Anthropic. second.py was written
from plan.md alone by an AI agent on a model of OpenAI, which had not seen count.py.
This file reads the data once, from a pipe, and keeps nothing. So the data can come
straight from the authors' page and never lie on a disk. It prints the report of
count.py (counts under 10 hidden), and then only whether second.py gets the same.
Never a row, never a value from the file, never a count that count.py hides.
"""

import contextlib
import hashlib
import io
import os
import sys
from datetime import datetime, timezone

import count
import second

WAYS = (("first", False, "first way"), ("second", True, "second way"))
HERE = os.path.dirname(os.path.abspath(__file__))


def fingerprints():
    for name in ("plan.md", "count.py", "second.py", "both.py"):
        with open(os.path.join(HERE, name), "rb") as file:
            print("  %-10s %s" % (name, hashlib.sha256(file.read()).hexdigest()))


def compare(raw, fingerprint, sizes, ticked):
    """The places where the two programs differ. Names of ways, groups and tests, never a number."""
    people = count.read_people(raw, fingerprint, sizes, ticked)
    other = second.tables(raw, sizes)
    wrong = []
    for key, second_way, label in WAYS:
        mine = count.tables(people, second_way)
        for group, name in count.GROUPS.items():
            table = [[mine[group][a, b] for b in count.ANSWERS] for a in count.ANSWERS]
            if table != [list(row) for row in other[key][group]]:
                wrong.append("%s, group %s" % (label, name))
    first = count.tables(people, False)
    personal, rest = first["personal"], first["non_personal"]
    added, switched = personal[count.HUMAN, count.BOTH], personal[count.HUMAN, count.AI]
    if added + switched and abs(count.binomial_p(added, switched) - second.p_value(added, switched)) > 1e-9:
        wrong.append("the test for chance")
    n1, n2 = count.clear(personal, count.HUMAN), count.clear(rest, count.HUMAN)
    for end, name in ((count.AI, "switched"), (count.BOTH, "added")):
        if n1 and n2:
            numbers = (personal[count.HUMAN, end], n1, rest[count.HUMAN, end], n2)
            pairs = zip(count.newcombe(*numbers), second.interval(*numbers))
            if any(abs(a - b) > 1e-9 for a, b in pairs):
                wrong.append("the interval for those who " + name)
    return wrong


def verdict(wrong):
    print("\n" + "=" * 78 + "\nTHE SECOND PROGRAM")
    if wrong:
        print("NOT THE SAME: " + "; ".join(wrong) + ".\nUse nothing above until we know why.")
    else:
        print("The same: all 216 counts, the test for chance and both intervals.")
    return 1 if wrong else 0


def main():
    print("Run on %s UTC. SHA-256 of what runs:" % datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M"))
    fingerprints()
    print()
    raw = sys.stdin.buffer.read()
    sys.stdin = io.TextIOWrapper(io.BytesIO(raw))
    if count.main(["-"]):
        return 1
    try:
        return verdict(compare(raw, count.FINGERPRINT, count.SIZES, count.TICKED))
    except Exception:  # an error text could hold a value from the file, so it is not shown
        print("\nSTOPPED: the second program did not finish. Use nothing above until we know why.")
        return 1


def test():
    """Both programs on the ten made-up people of count.py, then four planted mistakes."""
    raw = count.made_up_file()
    given = (raw, hashlib.sha256(raw).hexdigest(), count.MADE_UP_SIZES, count.MADE_UP_TICKED)
    good = compare(*given) == []
    print("ok    the same on ten made-up people" if good else "WRONG not the same on ten made-up people")
    bad = 0 if good else 1
    real = second.tables, second.p_value, second.interval

    def one_more(raw, sizes=None):
        result = real[0](raw, sizes)
        result["first"]["personal"][0][2] += 1
        return result

    def turned(raw, sizes=None):
        result = real[0](raw, sizes)
        result["second"]["open"] = [list(row) for row in zip(*result["second"]["open"])]
        return result

    for label, name, wrong_one in (
            ("one count is one too high", "tables", one_more),
            ("rows and columns are turned", "tables", turned),
            ("the test for chance is wrong", "p_value", lambda a, b: real[1](a, b) / 2),
            ("the interval is too narrow", "interval", lambda *n: tuple(x * 0.9 for x in real[2](*n)))):
        setattr(second, name, wrong_one)
        found = bool(compare(*given))
        second.tables, second.p_value, second.interval = real
        print(("ok    found: " if found else "WRONG not found: ") + label)
        bad += not found
    quiet = io.StringIO()
    with contextlib.redirect_stdout(quiet):
        second.test()
    print("ok    the second program's own test printed: " + " ".join(quiet.getvalue().split())[:60])
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(test() if sys.argv[1:] == ["--test"] else main())
