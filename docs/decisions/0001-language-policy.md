# 0001 · English for code and docs, Spanish for user-facing copy

- **Status:** Accepted (2026-12-08)

## Context

The users (staff and customers of a business in Cali, Colombia) speak Spanish. The codebase is
meant to be presented to recruiters and engineers anywhere.

## Decision

- Identifiers, comments, commit messages, pull requests and all documentation are in English.
- Everything a user reads is in Spanish: UI copy, WhatsApp messages, and API error messages that
  the UI shows as is. Error _codes_ stay in English (`ORDER_NOT_READY`).
- User-facing Spanish text lives in constants (`*.constants.ts`, `*_MESSAGES`), not inline.

## Consequences

- Reviews flag Spanish identifiers or comments, and inline Spanish strings outside constants.
- Tests may assert Spanish copy, since it is part of the behavior.
