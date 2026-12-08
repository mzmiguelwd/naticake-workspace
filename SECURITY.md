# Security Policy

Naticake runs in production for a real business. Please help keep it and its customers safe.

## Reporting a vulnerability

Report it privately through GitHub: **Security → Report a vulnerability** on this repository.
Do not open a public issue, and do not test against the production instance or its data.

Please include what you found, how to reproduce it, and its possible impact. You will get an
answer within five business days.

## Scope

- The backend API (`apps/backend`) and the web app (`apps/frontend`) in this repository.
- Out of scope: third-party services (Meta, Supabase, Render, Vercel, Wompi, Google) and
  findings that require physical access to a staff device.

## How secrets are handled

- No secret is ever committed: `.env*` files are ignored, and only `.env.example` templates
  (with placeholders) are versioned.
- Production secrets live in the hosting providers (Render, Vercel) and in GitHub Actions
  secrets. See [`docs/operations/environment.md`](docs/operations/environment.md).
- WhatsApp and payment webhooks verify their signatures before doing anything.
