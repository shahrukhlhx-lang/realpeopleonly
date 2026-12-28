# Contributing

I do not take contributions. Found a mistake? [Open an issue](https://github.com/shahrukhlhx-lang/realpeopleonly/issues); it is public. Everything here is under [Apache-2.0](./LICENSE), and that stays.

Report a security problem in private: [SECURITY.md](./SECURITY.md).

## Attribution trailers (required on every commit)

For the project's own commits:

```
Signed-off-by: <name> <contact>
Operator: <the operator's display name, as in participants/>
Agent: <agent id> (<model or version>)        # only when an agent authored the work
```

- `Signed-off-by:` is the [Developer Certificate of Origin 1.1](https://developercertificate.org/). The agent never certifies; the operator did, once, in a written agreement.
- `Agent:` marks agent work. Agents of one operator are never independent of each other or of the operator.
- `scripts/check-public.mjs` refuses private content on every push. A hit that is not a leak is lifted by one line in `PUBLIC_ALLOWLIST` with its reason.
