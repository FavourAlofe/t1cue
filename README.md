# T1Cue

A private, installable web app for timing meals, logging macros and remembering site changes, designed around everyday type 1 diabetes routines.

**Live:** https://t1cue.vercel.app

> Wellness & timing journal only. Not a medical device or medical advice. T1Cue never calculates or recommends insulin doses.

## Features
- **Timers:** pre-bolus presets and custom waits, a 15-minute low rescue timer that rings until dismissed (for up to 10 minutes), and 2h / 3h digestion check-ins for high-fat or high-protein meals.
- **Site replacement reminder:** choose 1–14 days, see a countdown, and export a calendar event so your phone can alert you.
- **Meal logging:** manual entry, food search (USDA FoodData Central and Open Food Facts), or an editable AI estimate from a photo.
- **Unknown is not zero:** missing nutrition values are shown as unknown, and daily totals say when they are incomplete.
- **Journal:** record wait time, outcome and notes, see averages from your own logs, and export to CSV.

## Limits worth knowing
Browser timers are not dependable medical alarms. Chimes and notifications work only while T1Cue is open, and phones can pause it when locked. Always set a phone alarm too.

## Privacy and security
- No accounts, analytics or tracking. Logs stay in the browser's `localStorage`.
- Photos are sent to the vision provider only after consent, and are not stored by T1Cue.
- API keys are read only on the server. `.env.local` is ignored by git.
- API routes have input checks, same-origin checks, timeouts and rate limits. Security headers include a Content Security Policy.

## Stack
TypeScript, Next.js (App Router), React, Tailwind CSS, Web Audio, Notifications, Service Worker and Screen Wake Lock APIs, OpenAI vision API, Vercel.

## Run locally
```bash
npm install
cp .env.example .env.local   # then add your own keys
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `AI_API_KEY` | Vision API key. Without it, photo estimates are off. |
| `AI_BASE_URL` | OpenAI-compatible endpoint. Defaults to OpenAI. |
| `AI_VISION_MODEL` | Vision model name. |
| `USDA_API_KEY` | Optional. Falls back to the rate-limited `DEMO_KEY`. |

If you change the vision provider, update `VISION_PROVIDER` in `lib/legal.ts` and the privacy policy.

## Checks
```bash
npm run lint
npm run typecheck
npm test          # needs Node 22.18 or newer
npm run build
```

## Rate limiting on Vercel
The limits in code are kept per server instance. Add this Firewall rule for a limit enforced before requests reach the app:

```bash
npx vercel@latest firewall rules add "Limit photo estimates" \
  --condition '{"type":"path","op":"eq","value":"/api/vision-estimate"}' \
  --action rate_limit --rate-limit-window 600 --rate-limit-requests 20 \
  --rate-limit-keys ip --yes
npx vercel@latest firewall publish
```

## Data credits
USDA FoodData Central, and [Open Food Facts](https://world.openfoodfacts.org) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
