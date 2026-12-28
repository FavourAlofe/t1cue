import { clampMacro, normalizeMacros } from "./macros";
import type { Confidence, FoodItem, VisionEstimate } from "./types";

const CONFIDENCE: Confidence[] = ["high", "medium", "low"];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function parseItem(value: unknown): FoodItem | null {
  const record = asRecord(value);
  if (!record || typeof record.name !== "string" || !record.name.trim()) {
    return null;
  }
  return {
    name: record.name.trim().slice(0, 120),
    portion:
      typeof record.portion === "string"
        ? record.portion.trim().slice(0, 80)
        : undefined,
    ...normalizeMacros({
      carbsG: clampMacro(record.carbsG),
      sugarG: clampMacro(record.sugarG),
      fiberG: clampMacro(record.fiberG),
      netCarbsG: clampMacro(record.netCarbsG),
      proteinG: clampMacro(record.proteinG),
      fatG: clampMacro(record.fatG),
      calories: clampMacro(record.calories),
    }),
  };
}

export function parseVisionEstimate(raw: unknown): VisionEstimate {
  const record = asRecord(raw);
  if (!record) throw new Error("Vision model returned an invalid estimate.");

  const totalsSource = asRecord(record.totals) ?? record;
  const items = Array.isArray(record.items)
    ? record.items.map(parseItem).filter((item): item is FoodItem => item !== null)
    : [];

  const confidence = CONFIDENCE.includes(record.confidence as Confidence)
    ? (record.confidence as Confidence)
    : "low";

  return {
    items,
    totals: normalizeMacros({
      carbsG: clampMacro(totalsSource.carbsG),
      sugarG: clampMacro(totalsSource.sugarG),
      fiberG: clampMacro(totalsSource.fiberG),
      netCarbsG: clampMacro(totalsSource.netCarbsG),
      proteinG: clampMacro(totalsSource.proteinG),
      fatG: clampMacro(totalsSource.fatG),
      calories: clampMacro(totalsSource.calories),
    }),
    confidence,
    notes:
      typeof record.notes === "string" ? record.notes.slice(0, 280) : undefined,
  };
}

export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Vision model did not return JSON.");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as unknown;
}

export const VISION_PROMPT = `You estimate nutrition from a food photo for a wellness journal.
Return ONLY JSON with this shape:
{
  "items": [{"name": string, "portion": string, "carbsG": number, "sugarG": number, "fiberG": number, "netCarbsG": number, "proteinG": number, "fatG": number, "calories": number}],
  "totals": {"carbsG": number, "sugarG": number, "fiberG": number, "netCarbsG": number, "proteinG": number, "fatG": number, "calories": number},
  "confidence": "high" | "medium" | "low",
  "notes": string
}
Rules:
- Estimate visible foods and portions.
- netCarbsG should be max(0, carbsG - fiberG) unless the food is known otherwise.
- Use numbers, not strings, for macros.
- Do not give insulin, dosing, or medical advice.
- If the image is not food, return zeros, empty items, and confidence "low".`;
