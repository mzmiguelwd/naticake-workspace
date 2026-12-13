# Desarrollo

Tools for the developer role (`/dev`, `dev:access`):

- Test phones: WhatsApp numbers whose messages create test data (`isTest`), so the bot can be
  tried in production without touching real data. `/api/test-phones`.
- `ApiStatus`: API health and version (`GET /api/health`).

## Code

`DevView` holds the two tabs. `useTestPhones` loads and changes the phones; `TestPhoneForm` and
`TestPhoneCard` render them. Spanish copy and the API limits live in `dev.constants.ts`.
