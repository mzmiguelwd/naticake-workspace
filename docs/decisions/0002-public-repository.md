# 0002 · Publish the existing repository, keeping its history

- **Status:** Accepted (2026-12-08). Consents confirmed on 2026-12-24.

## Context

Naticake started as a university project and now serves a real client. The team wants to show it
as work experience. Options were: publish the current repository, publish a fresh copy without
history, or keep it private.

## Decision

Publish the current repository so commits and pull requests stay as evidence of each member's
work. Before switching visibility:

1. Every contributor agrees, and the business owner agrees to show the Naticake name and flows
   (otherwise the brand is anonymized in docs and screenshots).
2. The history is clean of secrets (verified: see the audit, phase 1).
3. The repository has a license, a security policy, contribution notes and credits.
4. GitHub protections are on: protected `main`, secret scanning, Dependabot, CodeQL.

There is no public live demo; the README shows screenshots and a short video. The client's
production instance is never exposed for demos.

## Consequences

- Secrets must never reach git; `.env*` stays ignored and CI secrets stay in GitHub Secrets.
- Seeds, fixtures and screenshots use invented data only.
