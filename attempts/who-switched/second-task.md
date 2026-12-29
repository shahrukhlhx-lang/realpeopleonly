Write one Python program from the plan in plan.md (in this folder), and from nothing else.

Why: another program for the same plan exists already, written by AI agents of another company. Yours is the second one. The two are compared on the same data in one single run. That is only worth something if you have not seen the first one. So read only plan.md. Do not look anywhere else on this computer, and do not search the web for the study.

Nobody here has opened the data file, and you do not open or download it either. You need only its column names and the rules, and both stand in the plan.

The program is one file, Python 3.8 or newer, standard library only, with exactly these functions:

1. `tables(raw: bytes) -> dict`
   Takes the bytes of the CSV file. Returns {"first": {"personal": T, "non_personal": T, "open": T}, "second": {the same three}}. "first" is the first way of counting (mixed answers are their own kind), "second" is the second calculation (mixed answers count according to the named choices). T is a list of six lists of six integers: rows are day 1, columns are day 28, both in the order Human only, Both, AI only, No preference, Mixed answer, Missing.
   Follow points 1 to 8 under "Decided before looking" for ticks, blanks, group names and columns. If a needed column is missing or there twice, if a group name is unknown, or if a group does not have the size in the plan, raise ValueError. You need not check the fingerprint and the twelve totals.
2. `p_value(added: int, switched: int) -> float`
   The exact two-sided binomial test of point 19.
3. `interval(x1: int, n1: int, x2: int, n2: int) -> tuple`
   The 95% interval of point 20 for x1/n1 minus x2/n2, as two proportions (0.05 means five points).
4. `test() -> None`
   Your own test, on invented people only: all sixteen combinations of the four boxes, both ways, a missing value, 1.0 and 0.0, a wrong size, a missing column. It uses small made-up group sizes, so `tables` may take the expected sizes as an optional second argument. `python3 second.py --test` runs it and prints OK or what is wrong.

Hard rules: apart from test(), the program prints nothing, reads no file, writes no file and opens no connection. An error text never holds anything from the file, not even a column title or a group name that it found there.

You may try your program with invented data in this sandbox if that works. Your final answer is only the program, in one ```python block, without a word before or after it.
