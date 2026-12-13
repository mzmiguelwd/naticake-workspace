# Contributing

## Workflow

1. Branch from `develop`: `feat/<ticket>-<topic>`, `fix/<topic>`, `refactor/<topic>`, `docs/<topic>`.
2. Commit with [Conventional Commits](https://www.conventionalcommits.org/):
   `feat(orders): …`, `fix(bot): …`, `docs(audit): …`. Explain _why_ in the body when it is not obvious.
3. Run `npm run check` before pushing. It runs Prettier, ESLint, TypeScript, the test suites and
   both builds, exactly like CI.
4. Open a pull request to `develop`. `main` only receives releases from `develop`, and every
   merge to `main` deploys to production.

## Conventions

- Code, comments, commits and docs in English; user-facing copy in Spanish
  ([ADR 0001](docs/decisions/0001-language-policy.md)).
- Architecture and folder rules: [`docs/architecture/conventions.md`](docs/architecture/conventions.md).
- Each backend module and frontend feature keeps its `README.md` up to date.
- Database changes go through Prisma migrations; data fixes for existing databases go in a
  migration too, because the seed never rewrites editable roles.
- Seeds, fixtures and screenshots use invented data only. Never commit real customer data.

## Local setup

See the [README](README.md#local-development).
