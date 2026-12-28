# Nexora Voice Guide — secure live AI setup

The Voice Guide has a server-side endpoint at `/api/voice-guide`. Live AI is disabled by default. The browser never receives the provider API key.

## Environment variables

A project owner / responsible adult must review provider terms, account eligibility, and possible usage charges before enabling a paid API integration.

- `OPENAI_API_KEY`: secret provider key. Add as an encrypted Vercel environment variable; never place it in HTML, browser JavaScript, GitHub, or a public issue.
- `OPENAI_MODEL`: optional model override. Default: `gpt-6.3-astra` (confirm model access and pricing before enabling live requests).
- `VOICE_GUIDE_LIVE_ENABLED`: set to `true` only after reviewing rate limiting and usage controls.

Do not enable live mode until provider-side usage limits and platform abuse protections are configured. The endpoint also applies a small per-instance IP throttle, but serverless in-memory throttling is best-effort and is not a substitute for a persistent rate limiter or platform firewall.

## Behaviour

- POST `/api/voice-guide` with JSON `{ "message": "...", "language": "ur" }`.
- Urdu replies use Urdu script; English replies use plain English.
- Uses the Responses endpoint with `store: false`.
- Input is capped at 1,800 characters; output is capped at 520 tokens.
- This site does not store conversation history.
- If live mode is disabled or the service is unavailable, the page falls back to the curated built-in guidance library.
- Spoken output and speech recognition remain browser/device features. Urdu speech synthesis appears only when the device exposes an Urdu voice; the tool does not mislabel a Hindi voice as Urdu.\n- Use the Test voice button to preview the selected language voice.

## Test

With live mode disabled, POST requests return HTTP 503 and the front end should gracefully show built-in guidance. After an authorised owner configures the environment variables and abuse controls, test short English and Urdu questions, then review provider usage and Vercel function logs.
