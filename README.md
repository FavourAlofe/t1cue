# T1Cue — Pre-Bolus Timer & Macro Companion

> *Time your meals, estimate macros in seconds, and learn what pre-bolus wait windows work best for your body.*

Wellness & timing journal only. Not a medical device or medical advice.

## MVP Scope & Features
1. **Pre-Bolus Countdown Timer (Hero Feature):**
   - Presets (e.g., `5 min`, `15 min`, `20 min`, `Custom`) + optional label (*"Just Bolused — Waiting to Eat"*).
   - Timestamp-based countdown (accurate across backgrounded tabs), Web Audio chime + Browser Notification when the cue hits `00:00`.
   - Quick **"15-Min Low Rescue Timer"** preset button for fast-carb check-ins.
2. **3-Way Meal & Macro Logger (Cronometer-Lite):**
   - **Snap / Upload Photo (AI Estimator):** Uses `<input type="file" accept="image/*" capture="environment" />` → Vision LLM returns itemized breakdown + editable `carbsG`, `sugarG`, `fiberG`, `netCarbsG`, `proteinG`, `fatG`, `calories`.
   - **Food Search:** Query USDA FoodData Central & Open Food Facts.
   - **Quick Manual Entry** + **Daily Macro Ledger** (progress bars for daily Carbs, Net Carbs, Sugar, Protein, Fat, Calories).
3. **Slow-Absorption Pacing Alert:**
   - Automatically flags meals with `>= 25g fat` or `>= 30g protein` as slow-release meals and offers a 1-tap secondary **2h / 3h Check-In Timer**.
4. **Wait-Time & Outcome Pattern Journal:**
   - Log meal + wait duration used + outcome tag (`Smooth`, `Spiked`, `Dropped Early`) + notes.
   - Simple Insights Card: shows average smooth wait time per meal category (e.g., *"Oatmeal / Breakfast: 20 min avg on Smooth logs"*).
5. **CSV Export:** Download personal meal & timing logs as `.csv` for endocrinologist/dietitian visits.

## Privacy
- Meal logs, timers, and daily targets stay in the browser (`localStorage`).
- This app does not store health logs on a T1Cue server.
- Photo estimates send a compressed image to the vision provider configured in server env vars.
- Food search queries go to USDA FoodData Central and Open Food Facts.
- Keep API keys in `.env.local` or the host’s environment settings. Do not commit `.env.local`.

## Environment Variables (`.env.local`)
Copy `.env.example` to `.env.local` and fill values locally.

- `AI_API_KEY` *(OpenAI / xAI / other OpenAI-compatible vision key)*
- `AI_BASE_URL` *(optional, defaults to OpenAI-compatible endpoint)*
- `AI_VISION_MODEL` *(e.g., `gpt-4o-mini`, `grok-2-vision-latest`, etc.)*
- `USDA_API_KEY` *(optional; the server falls back to USDA `DEMO_KEY`, which is rate-limited)*

Manual macro entry works even if vision or USDA keys are unset.

## Run & Deploy
```bash
npm install
cp .env.example .env.local
npm run dev
```

Production build:

```bash
npm run build
npm start
```

Vercel: add the same environment variables in the project settings, then deploy. Do not paste keys into chat or commit them.
