# Configuración del negocio

Business settings (`/settings`, `settings:manage`), read by the WhatsApp bot and the public page.

## Screens

`WeeklyHoursCard` (opening hours), `ExceptionsCard` (closed days, extended hours),
`UpcomingDaysCard` (preview of the next days) and `BotSettingsCard` (bot on/off, time to pay,
bank transfer instructions, delivery policy). Blank instructions mean the team sends how to pay
by hand; the time to pay is the link's validity or the time to send a transfer proof.
The "Página pública" group gathers what the public page shows. `StorefrontPageCard` edits the
hero photos (`PagePhotoField`; empty means a catalog photo), the hero title and tagline, the store
address and the social usernames. `pageSettingsChanges` sends the texts and removed photos first
and then one request per new photo, so no request carries more than one 2 MB photo.
`FortuneNotesCard` edits the notes of the fortune cookie, one per line (`parseFortuneNotes`: 1 to
12 notes of 3 to 80 characters).

## Data

`GET|PATCH /api/settings/business`, `PUT /api/settings/business/hours`,
`PUT|DELETE /api/settings/business/exceptions/:date`.

## Code

Spanish copy, weekday names and the API limits in `settings.constants.ts`; dates, hours, the bot
settings changes and the special-day payload in `settings.utils.ts`, tested in `__tests__/`. The
on/off toggle is the shared `components/ui/Switch`.
