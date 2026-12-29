import csv
import io
import math
import re
import sys


_SIZES = {"personal": 310, "non_personal": 337, "open": 334}
_COLUMNS = ("topic_condition",) + tuple(
    "choice_" + box + "_personal_" + day
    for day in ("pre", "post")
    for box in ("ai", "human_online", "human_inperson", "no_pref")
)
_TICKS = {"0": 0, "0.0": 0, "1": 1, "1.0": 1}
_HUMAN, _BOTH, _AI, _NO_PREF, _MIXED, _MISSING = range(6)

# Point 5 gives categories. Match common spellings in column titles only.
_PRIVATE = re.compile(
    r"\b(?:"
    r"(?:first|middle|last|full|given|family|sur|user|display|real|legal|participant)?\s*name"
    r"|(?:e\s*mail|ip|home|street|postal|mailing|residential|physical)?\s*addr(?:ess)?\d*"
    r"|e\s*mail|ip|street"
    r"|d\s*o\s*b|date\s*of\s*birth|birth\s*(?:date|day)|bday"
    r"|(?:worker|mturk|turker|prolific)\s*(?:id|pid|identifier|number|num|no)"
    r"|^worker$"
    r")\b"
)


def tables(raw: bytes, expected_sizes=None) -> dict:
    """Count day 1 rows by day 28 columns. Optional sizes are keyed by group."""
    if expected_sizes is None:
        expected_sizes = _SIZES

    result = {
        rule: {group: [[0] * 6 for _ in range(6)] for group in _SIZES}
        for rule in ("first", "second")
    }
    counts = dict.fromkeys(_SIZES, 0)

    try:
        reader = csv.reader(
            io.StringIO(raw.decode("utf-8-sig"), newline=""),
            strict=True,
        )
        header = next(reader, [])

        for title in header:
            words = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", title)
            normalized = re.sub(r"[\W_]+", " ", words.casefold()).strip()
            if _PRIVATE.search(normalized):
                raise ValueError("Disallowed column")

        if any(header.count(key) != 1 for key in _COLUMNS):
            raise ValueError("Missing or duplicate required column")

        group_index, *boxes = [header.index(key) for key in _COLUMNS]

        for row in reader:
            if not row:
                continue

            if group_index >= len(row) or row[group_index] not in counts:
                raise ValueError("Unknown group")

            group = row[group_index]
            counts[group] += 1
            days = []

            for indices in (boxes[:4], boxes[4:]):
                ai, online, in_person, no_pref = (
                    _TICKS.get(row[i].strip()) if i < len(row) else None
                    for i in indices
                )

                if None in (ai, online, in_person, no_pref):
                    days.append((_MISSING, _MISSING))
                    continue

                if online or in_person:
                    named = _BOTH if ai else _HUMAN
                elif ai:
                    named = _AI
                else:
                    answer = _NO_PREF if no_pref else _MISSING
                    days.append((answer, answer))
                    continue

                days.append((_MIXED if no_pref else named, named))

            (pre, pre_named), (post, post_named) = days
            result["first"][group][pre][post] += 1
            result["second"][group][pre_named][post_named] += 1

    except (UnicodeError, csv.Error):
        raise ValueError("Invalid CSV encoding or syntax") from None

    if counts != expected_sizes:
        raise ValueError("Unexpected group sizes")

    return result


def p_value(added: int, switched: int) -> float:
    """Exact two-sided fair split test. NaN means no changes to test."""
    if added < 0 or switched < 0:
        raise ValueError("Negative count")

    n = added + switched
    if n == 0:
        return math.nan

    tail = sum(math.comb(n, k) for k in range(min(added, switched) + 1))
    return min(1.0, (2 * tail) / (1 << n))


def interval(x1: int, n1: int, x2: int, n2: int) -> tuple:
    """Newcombe method 10, using uncorrected 95% Wilson limits."""
    z = 1.959963984540054
    z2 = z * z
    bounds = []

    for x, n in ((x1, n1), (x2, n2)):
        if n <= 0 or not 0 <= x <= n:
            raise ValueError("Invalid proportion")

        p = x / n
        center = (x + z2 / 2) / (n + z2)
        radius = z * math.sqrt(x * (n - x) / n + z2 / 4) / (n + z2)
        lower = 0.0 if x == 0 else center - radius
        upper = 1.0 if x == n else center + radius
        bounds.append((p, lower, upper))

    (p1, lo1, hi1), (p2, lo2, hi2) = bounds
    difference = p1 - p2

    return (
        difference - math.hypot(p1 - lo1, hi2 - p2),
        difference + math.hypot(hi1 - p1, p2 - lo2),
    )


def test() -> None:
    sizes = {"personal": 1, "non_personal": 1, "open": 1}
    header = (
        "topic_condition,choice_ai_personal_pre,choice_human_online_personal_pre,"
        "choice_human_inperson_personal_pre,choice_no_pref_personal_pre,"
        "choice_ai_personal_post,choice_human_online_personal_post,"
        "choice_human_inperson_personal_post,choice_no_pref_personal_post"
    )

    # Bits are AI, online human, in-person human, no preference.
    # The two integers are expected categories under the first and second rules.
    cases = (
        ("0000", 5, 5),
        ("0001", 3, 3),
        ("0010", 0, 0),
        ("0011", 4, 0),
        ("0100", 0, 0),
        ("0101", 4, 0),
        ("0110", 0, 0),
        ("0111", 4, 0),
        ("1000", 2, 2),
        ("1001", 4, 2),
        ("1010", 1, 1),
        ("1011", 4, 1),
        ("1100", 1, 1),
        ("1101", 4, 1),
        ("1110", 1, 1),
        ("1111", 4, 1),
    )

    body = (
        "\npersonal,{boxes}, 1.0 ,0.0,0,0"
        "\nnon_personal,0,1,0,0,{boxes}"
        "\nopen,1,1,,1,0,0,0,1\n"
    )

    for bits, first, second in cases:
        sample = (header + body.format(boxes=",".join(bits))).encode()
        actual = tables(sample, sizes)
        expected = {}

        for rule, code in (("first", first), ("second", second)):
            expected[rule] = {}
            for group, i, j in (
                ("personal", code, 2),
                ("non_personal", 0, code),
                ("open", 5, 3),
            ):
                matrix = [[0] * 6 for _ in range(6)]
                matrix[i][j] = 1
                expected[rule][group] = matrix

        if actual != expected:
            raise AssertionError("Incorrect transition for invented case " + bits)

    body = body.format(boxes="1,0,0,1")
    raw = (header + body).encode()

    for invalid in ("NA", "TRUE", "yes", "2", "1.00"):
        sample = raw.replace(b",,", b"," + invalid.encode() + b",")
        result = tables(sample, sizes)
        if any(result[rule]["open"][5][3] != 1 for rule in result):
            raise AssertionError("Invalid tick was counted")

    for problem, sample, counts in (
        ("wrong size", raw, dict(sizes, open=2)),
        ("missing column", (header.rsplit(",", 1)[0] + body).encode(), sizes),
        ("duplicate column", (header + ",topic_condition" + body).encode(), sizes),
        ("unknown group", raw.replace(b"\nopen,", b"\nOpen,"), sizes),
        ("private column", (header + ",worker_id" + body).encode(), sizes),
    ):
        try:
            tables(sample, counts)
        except ValueError:
            continue
        raise AssertionError("Failed to reject " + problem)

    for a, b, expected_p in (
        (8, 2, 112 / 1024),
        (9, 1, 22 / 1024),
        (3, 7, 352 / 1024),
        (4, 4, 1.0),
        (0, 5, 1 / 16),
    ):
        if p_value(a, b) != expected_p or p_value(b, a) != expected_p:
            raise AssertionError("Incorrect binomial probability")

    if not math.isnan(p_value(0, 0)):
        raise AssertionError("Test performed without changes")

    lo, hi = interval(1, 1, 0, 1)
    if not math.isclose(lo, 1 - math.sqrt(2) * 0.7934506856227626) or hi != 1:
        raise AssertionError("Incorrect interval at the boundaries")

    lo, hi = interval(5, 10, 5, 10)
    z = 1.959963984540054
    half_width = z / math.sqrt(2 * (10 + z * z))
    if not (math.isclose(lo, -half_width) and math.isclose(hi, half_width)):
        raise AssertionError("Incorrect interval for equal proportions")

    print("OK")


if __name__ == "__main__" and sys.argv[1:] == ["--test"]:
    test()
