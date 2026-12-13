# Combos

POS combos with a fixed discount (`/combos`, `combos:manage`).

## Screens

`CombosView` with `ComboCard`s and `ComboFormDialog` (create and edit, one component).

## Data

`GET|POST /api/combos`, `PATCH|DELETE /api/combos/:id`. The checkout reads active combos with
`useCombos(true)`.

## Rules worth knowing

Server validation errors come per field; the form shows the first one (`apiErrorSummary`).

## Code

Spanish copy, the API limits and the status filters in `combos.constants.ts`; filtering, validation
and the payload in `combos.utils.ts`, tested in `__tests__/`.
