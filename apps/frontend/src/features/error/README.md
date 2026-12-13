# Error pages

`NotFoundView` (unknown route) and `AccessDeniedView` (signed in but without the permission for the
route). Both offer a way back to the user's home screen.

Both render `StatusPage`; their copy is in `error.constants.ts`.

`AppErrorView` is the router's error screen: inside the app shell for a crashed screen, full
screen for anything above it. When the crash is a screen file that no longer exists (a new version
was deployed while the app was open), it reloads once on its own; a short cooldown in
`sessionStorage` stops a reload loop. Otherwise it offers a "Recargar" button.
