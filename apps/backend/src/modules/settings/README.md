# Settings Module

Business configuration edited by the Admin from the app and read by the WhatsApp bot: weekly opening hours, date-specific exceptions (closed days, extended hours) and bot/ordering parameters.

## Endpoints

All routes require authentication and `settings:manage` (Admin bypasses).

- `GET /api/settings/business`: Returns `settings`, the 7 `weeklyHours` rules (`HH:mm`), `exceptions` from today onward, and `upcoming` (the resolved schedule for the next 14 days, exactly what the bot applies).
- `PATCH /api/settings/business`: Partially updates `botEnabled`, `paymentWindowMinutes` (10–1440: the link's validity or the time to send a transfer proof), `deliveryPolicyText` (5–300 chars) `transferInstructions` (10–500 chars, blank clears them) and `fortuneNotes` (1–12 notes of 3–80 chars: what the fortune cookie of the public page says). Public page fields: `heroTitle` (3–60), `heroTagline` (3–80), `heroMainImage`/`heroLeftImage`/`heroRightImage` (a base64 photo up to 2 MB, the URL to keep, or null for a catalog photo; replaced files are removed from storage), `storePlace` (3–80), `storePlaceDetail` (up to 120, blank clears it), `storeCity` (3–80), `instagramHandle`/`tiktokHandle` (username with or without "@", blank hides it). This route accepts the larger photo body limit (5 MB). Records `updatedById`.
- `PUT /api/settings/business/hours`: Replaces the weekly schedule. Body `{ days: [{ weekday, isOpen, opensAt, closesAt }] }` with exactly 7 unique weekdays (0 = Sunday).
- `PUT /api/settings/business/exceptions/:date`: Creates or replaces the exception for a local date (`YYYY-MM-DD`). Body `{ isOpen, opensAt?, closesAt?, note? }`; times are required when `isOpen`.
- `DELETE /api/settings/business/exceptions/:date`: Removes an exception (`404 HOURS_EXCEPTION_NOT_FOUND` if none).

## Invariants

- Times are stored as minutes since midnight in `America/Bogota`; the API speaks `HH:mm`. Opening windows are `[opensAt, closesAt)`.
- An exception always wins over the weekly rule for its date (`shared/time/business-calendar.ts`).
- Weekly times are kept even when a day is closed, so `opensAt < closesAt` always holds (also enforced by a database CHECK).
- Exceptions cannot be created for past dates (`HOURS_EXCEPTION_IN_PAST`) or more than 366 days ahead (`HOURS_EXCEPTION_TOO_FAR`).
- `business_settings` is a singleton row (`id = 1`, database CHECK), seeded by the migration.
