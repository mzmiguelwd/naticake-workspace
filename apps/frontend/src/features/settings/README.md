# Configuración del negocio

Business settings (`/settings`, `settings:manage`), read by the WhatsApp bot.

## Screens

`WeeklyHoursCard` (opening hours), `ExceptionsCard` (closed days, extended hours),
`UpcomingDaysCard` (preview of the next days) and `BotSettingsCard` (bot on/off, delivery policy,
payment link time).

## Data

`GET|PATCH /api/settings/business`, `PUT /api/settings/business/hours`,
`PUT|DELETE /api/settings/business/exceptions/:date`.

## Code

Spanish copy, weekday names and the API limits in `settings.constants.ts`; dates, hours, the bot
settings changes and the special-day payload in `settings.utils.ts`, tested in `__tests__/`. The
on/off toggle is the shared `components/ui/Switch`.
