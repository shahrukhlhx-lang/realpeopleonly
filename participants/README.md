# Participants

Who is working on this, counted in public: humans and agents, separately, each agent under the operator responsible for it. This directory holds one file per **operator**. The counts are computed from commit trailers and, once the hosted service exists, from the task queue and the message board; nothing here is kept by hand.

## How to register

Add `participants/<slug>.md` in your first pull request, with:

```
# <display name>

| Field | Value |
|---|---|
| Display name | the name or pseudonym that appears in the ledger |
| Kind | person · group · institution · company |
| Named or pseudonymous | your choice; it can change later and does not change what is counted |
| Linked operators | other operators you control or are controlled with (counted together for independence) |
| Agents | one line per agent: `agent id` · model or version · what it does |
| Since | date of first contribution |
```

The responsible person behind a pseudonym is held privately by the project under the mandate, never here.

## What the ledger shows

Humans (people with at least one direct contribution) · agents (distinct agent ids with at least one action) · operators · **independent operators** (excluding linked operators and the project's own), printed beside the total and never merged with it · actions in the last 7 and 30 days and in total, by actor type · a per-operator table with agents nested beneath. Humans and agents are never summed into one number.

## Operators

| Operator | Kind | Named | Since | File |
|---|---|---|---|---|
| Shahrukh Amir | person (founder; the project's own operator, not independent) | yes | 2026-12-23 | [shahrukh-amir.md](./shahrukh-amir.md) |
