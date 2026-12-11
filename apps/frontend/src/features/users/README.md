# Equipo de trabajo

Staff accounts (`/users`, `users:manage`).

## Screens

`UsersView` with filters, `UserCard`s, `UserFormDialog` (create; `EditUserForm` to edit) and
`DeleteUserDialog`.

## Data

`GET /api/users`, `GET /api/users/roles`, `POST /api/users`, `PATCH /api/users/:id`,
`PATCH /api/users/:id/status`, `DELETE /api/users/:id`.

## Rules worth knowing

- The last active admin cannot be removed or demoted; a user cannot delete themselves.
- A user with sales history can only be deactivated.

## Code

`UserForm` and `EditUserForm` share `UserProfileFields` and `components/ui/PasswordInput`.
Spanish copy in `users.constants.ts`; search, permissions on a user, validation and payloads in
`users.utils.ts`, tested in `__tests__/`.
