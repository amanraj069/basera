# Contributing

Thanks for looking at Basera. Small, focused pull requests are the easiest to review.

## Before you open a pull request

```sh
pnpm install
pnpm lint    # eslint, prettier and two type checks
pnpm test    # unit tests
```

CI runs the same two commands and a cdk synth with cdk-nag. A pull request merges only when CI is green.

## Rules the code keeps

These are product rules, and a change that breaks one will not be merged.

- Nobody counts as sheltered until their crew drops them at the shelter. A medical handoff is never counted as sheltered.
- Code decides every number. A model may only word the crew briefing, and `functions/briefing/check.ts` checks every draft.
- Never remove a timeout, a reroute, an escalation, a revisit, a claim expiry, the face check or the photo expiry to make a test pass.
- No names and no phone numbers are stored. Public views round every location to 2 decimals.
- Simulated data is always tagged SIMULATED.
- Every screen has loading, empty, error and full states, in English and Hindi, in light and dark.

## Style

- TypeScript in strict mode, with no `any` and no lint disables.
- Comments are short and say why, in plain English.
- Commit messages are short and plain, for example `fix: late tap after the deadline`.
