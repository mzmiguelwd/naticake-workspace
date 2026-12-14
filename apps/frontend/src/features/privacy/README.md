# Privacy

Page at `/privacidad`: the personal data policy that Ley 1581 de 2012 asks a business to
publish. It needs no sign-in, so the router mounts it outside the guest-only and staff routes. Nothing in
the app links to it for now: the URL is shared when a customer or a reviewer asks for it.

- `privacy.constants.ts`: who is responsible for the data (`PRIVACY_CONTROLLER`), the effective
  date and the whole text. Update the date whenever the text changes.
- The backend can link to this page from the bot's greeting when `PRIVACY_POLICY_URL` is set.
  It is unset in production for now, so ordering stays short; the page is shared on request.
- Google (Gemini) is not listed because production runs without the free-text assistant; add it
  back if `GEMINI_API_KEY` is set.
- The text describes what the app really does (no copy of payment proofs, no promotional
  messages, the providers that process data). Keep it in step with the code.
