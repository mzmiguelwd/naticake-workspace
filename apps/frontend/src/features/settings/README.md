# Configuración del negocio

Business settings (`/settings`, `settings:manage`), read by the WhatsApp bot.

## Screens

`WeeklyHoursCard` (opening hours), `ExceptionsCard` (closed days, extended hours),
`UpcomingDaysCard` (preview of the next days) and `BotSettingsCard` (bot on/off, time to pay,
bank transfer instructions, delivery policy). Blank instructions mean the team sends how to pay
by hand; the time to pay is the link's validity or the time to send a transfer proof.

## Data

`GET|PATCH /api/settings/business`, `PUT /api/settings/business/hours`,
`PUT|DELETE /api/settings/business/exceptions/:date`.

## Code

Spanish copy, weekday names and the API limits in `settings.constants.ts`; dates, hours, the bot
settings changes and the special-day payload in `settings.utils.ts`, tested in `__tests__/`. The
on/off toggle is the shared `components/ui/Switch`.
