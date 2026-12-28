import type { Macros, MacroValue, MealLog } from "./types";

export const EMPTY_MACROS: Macros = {
  carbsG: null,
  sugarG: null,
  fiberG: null,
  netCarbsG: null,
  proteinG: null,
  fatG: null,
  calories: null,
};

export const DEFAULT_TARGETS: Macros = {
  carbsG: 150,
  sugarG: 50,
  fiberG: 25,
  netCarbsG: 125,
  proteinG: 80,
  fatG: 60,
  calories: 1800,
};

export const MACRO_FIELDS: { key: keyof Macros; label: string; unit: string }[] =
  [
    { key: "carbsG", label: "Carbs", unit: "g" },
    { key: "netCarbsG", label: "Net carbs", unit: "g" },
    { key: "sugarG", label: "Sugar", unit: "g" },
    { key: "fiberG", label: "Fiber", unit: "g" },
    { key: "proteinG", label: "Protein", unit: "g" },
    { key: "fatG", label: "Fat", unit: "g" },
    { key: "calories", label: "Calories", unit: "kcal" },
  ];

export const LEDGER_FIELDS: { key: keyof Macros; label: string; unit: string }[] =
  [
    { key: "carbsG", label: "Carbs", unit: "g" },
    { key: "netCarbsG", label: "Net carbs", unit: "g" },
    { key: "sugarG", label: "Sugar", unit: "g" },
    { key: "proteinG", label: "Protein", unit: "g" },
    { key: "fatG", label: "Fat", unit: "g" },
    { key: "calories", label: "Calories", unit: "kcal" },
  ];

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Reads a macro. Anything missing or invalid becomes `null` (unknown), never 0. */
export function readMacro(value: unknown): MacroValue {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return round1(Math.min(n, 10000));
}

export function deriveNetCarbs(carbsG: MacroValue, fiberG: MacroValue): MacroValue {
  if (carbsG === null || fiberG === null) return null;
  return round1(Math.max(0, carbsG - fiberG));
}

/** Derives net carbs only when the field is absent. An explicit `null` stays unknown. */
export function normalizeMacros(
  input: Partial<Record<keyof Macros, unknown>> | undefined,
): Macros {
  const carbsG = readMacro(input?.carbsG);
  const fiberG = readMacro(input?.fiberG);

  return {
    carbsG,
    sugarG: readMacro(input?.sugarG),
    fiberG,
    netCarbsG:
      input?.netCarbsG === undefined
        ? deriveNetCarbs(carbsG, fiberG)
        : readMacro(input.netCarbsG),
    proteinG: readMacro(input?.proteinG),
    fatG: readMacro(input?.fatG),
    calories: readMacro(input?.calories),
  };
}

export function scaleMacros(macros: Macros, factor: number): Macros {
  const scaled = { ...macros };
  for (const { key } of MACRO_FIELDS) {
    const value = macros[key];
    scaled[key] = value === null ? null : round1(value * factor);
  }
  return scaled;
}

/** Macros for a typed weight. Without a valid weight every value is unknown. */
export function macrosForGrams(per100g: Macros, grams: string): Macros {
  const weight = readMacro(grams);
  if (weight === null || weight === 0) return EMPTY_MACROS;
  return scaleMacros(per100g, weight / 100);
}

export function hasAnyMacro(macros: Macros): boolean {
  return MACRO_FIELDS.some(({ key }) => macros[key] !== null);
}

export function formatMacro(value: MacroValue, unit = "g"): string {
  if (value === null) return "unknown";
  return unit === "g" ? `${value}g` : `${value} ${unit}`;
}

export function isSlowAbsorption(macros: Pick<Macros, "fatG" | "proteinG">) {
  return (macros.fatG ?? 0) >= 25 || (macros.proteinG ?? 0) >= 30;
}

export function startOfLocalDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function mealsForDay(meals: MealLog[], now: number) {
  const dayStart = startOfLocalDay(now);
  // Step by calendar day: days are 23 or 25 hours long when clocks change.
  const next = new Date(dayStart);
  next.setDate(next.getDate() + 1);
  const dayEnd = next.getTime();
  return meals.filter((meal) => meal.createdAt >= dayStart && meal.createdAt < dayEnd);
}

export type MacroTotal = {
  value: number;
  /** How many meals had no value for this field, so the total is a minimum. */
  unknownCount: number;
};

export function sumMacro(meals: MealLog[], key: keyof Macros): MacroTotal {
  let value = 0;
  let unknownCount = 0;
  for (const meal of meals) {
    const amount = meal[key];
    if (amount === null || amount === undefined) unknownCount += 1;
    else value += amount;
  }
  return { value: round1(value), unknownCount };
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
