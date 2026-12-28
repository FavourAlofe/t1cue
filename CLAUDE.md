# CLAUDE.md — T1Cue

## Role & Mindset
You are building **T1Cue**, a Type1 Diabetes pre-bolus timer, AI food-photo carb/macro estimator, and meal absorption journal PWA.

## CRITICAL LEGAL & SAFETY GUARDRAILS (Non-Negotiable)
1. **NO INSULIN DOSING MATH:** Do **NOT** calculate insulin units, carb-to-insulin ratios, correction factors, or recommend dual-wave/extended bolus splits. Removing insulin dosing keeps this a Wellness/Nutrition & Timing tool (FDA, Health Canada SaMD, and Apple Guideline 1.4.2 compliant).
2. **Safe Fat/Protein Alert Instead:** When a meal is high in fat (`>= 25g`) or protein (`>= 30g`), show an educational **"Slow-Absorption Meal Alert"** noting digestion may take 3–5 hours and offer an optional secondary **Digestion Check-In Timer**.
3. **AI Photo Safety Banner:** Every AI food-photo estimate MUST render as **editable inputs** with a confidence badge and a visible warning: *"AI estimate (±15–30% variance). Always verify nutrition labels or a food scale before making diabetes decisions."*
4. **Persistent Disclaimer:** Include a clear footer/onboarding note: *"Wellness & timing journal only. Not a medical device or medical advice."*

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS + `lucide-react`
- **Storage:** Browser `localStorage` / IndexedDB (privacy-first: zero health logs stored on external servers)
- **APIs:**
  - `/api/vision-estimate` — Multimodal Vision API returning strict JSON macros from an uploaded/captured food image
  - `/api/nutrition/search` — USDA FoodData Central + Open Food Facts search
- **Notifications/Timers:** Store `endTimestamp` (epoch ms) so countdown stays accurate if browser tab backgrounds; trigger Web Audio chime + Browser `Notification` API (with permission button).

## Verification
Run `npm run build` and check zero TypeScript/lint errors before finishing.