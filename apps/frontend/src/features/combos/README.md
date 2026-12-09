# Combos

POS combos with a fixed discount (`/combos`, `combos:manage`).

## Screens

`CombosView` with `ComboCard`s and `ComboFormDialog` (create and edit, one component).

## Data

`GET|POST /api/combos`, `PATCH|DELETE /api/combos/:id`. The checkout reads active combos with
`useCombos(true)`.

## Rules worth knowing

Server validation errors come per field; the form shows the first one (`apiErrorSummary`).
