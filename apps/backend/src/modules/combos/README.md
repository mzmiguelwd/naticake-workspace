# Combos Module

Product combos sold at the POS: a named bundle with a fixed discount in COP applied once per
combo unit. Order creation (`modules/orders`) reads the active combos and applies the discount
server-side; this module only manages the combo catalog.

## Endpoints

All routes require authentication.

- `GET /api/combos?onlyActive=true|false`: Lists combos, active first, then by name. Requires `combos:view`.
- `GET /api/combos/:id`: One combo. Requires `combos:view`.
- `POST /api/combos`: Creates a combo (`name`, optional `description`, `discountAmount`, `isActive`). Requires `combos:manage`.
- `PATCH /api/combos/:id`: Partial update; at least one field. Requires `combos:manage`.
- `DELETE /api/combos/:id`: Deletes a combo. Requires `combos:manage`.

## Architecture

- `combos.routes.ts` -> `combos.controller.ts` -> `combos.service.ts` -> `combos.repository.ts`.
- The repository returns `ComboDto` (money as a number, dates as ISO strings); Prisma types never leave it.
- Invalid input answers `422 VALIDATION_ERROR` with the problem per field in `details`; a missing combo answers `404 COMBO_NOT_FOUND` (`combos.errors.ts`).

## Invariants

- `discountAmount` is positive, at most `COMBO_MAX_DISCOUNT` and has at most two decimals.
- Name and description lengths are capped by `COMBO_NAME_MAX_LENGTH` and `COMBO_DESCRIPTION_MAX_LENGTH`.
