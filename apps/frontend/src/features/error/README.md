# Error pages

`NotFoundView` (unknown route) and `AccessDeniedView` (signed in but without the permission for the
route). Both offer a way back to the user's home screen.

Both render `StatusPage`; their copy is in `error.constants.ts`.
