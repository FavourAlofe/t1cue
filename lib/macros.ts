import type { Macros, MealLog } from "./types";

export const EMPTY_MACROS: Macros = {
  carbsG: 0,
  sugarG: 0,
  fiberG: 0,
  netCarbsG: 0,
  proteinG: 0,
  fatG: 0,
  calories: 0,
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
  return Math.round((Number.isFinite(value) ? value : 0) * 10) / 10;
}

export function clampMacro(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return round1(Math.min(n, 10000));
}

export function normalizeMacros(input: Partial<Macros> | undefined): Macros {
  const carbsG = clampMacro(input?.carbsG);
  const fiberG = clampMacro(input?.fiberG);
  const netCarbsG =
    input?.netCarbsG === undefined
      ? round1(Math.max(0, carbsG - fiberG))
      : clampMacro(input.netCarbsG);

  return {
    carbsG,
    sugarG: clampMacro(input?.sugarG),
    fiberG,
    netCarbsG,
    proteinG: clampMacro(input?.proteinG),
    fatG: clampMacro(input?.fatG),
    calories: clampMacro(input?.calories),
  };
}

export function addMacros(a: Macros, b: Macros): Macros {
  return normalizeMacros({
    carbsG: a.carbsG + b.carbsG,
    sugarG: a.sugarG + b.sugarG,
    fiberG: a.fiberG + b.fiberG,
    netCarbsG: a.netCarbsG + b.netCarbsG,
    proteinG: a.proteinG + b.proteinG,
    fatG: a.fatG + b.fatG,
    calories: a.calories + b.calories,
  });
}

export function scaleMacros(macros: Macros, factor: number): Macros {
  return normalizeMacros({
    carbsG: macros.carbsG * factor,
    sugarG: macros.sugarG * factor,
    fiberG: macros.fiberG * factor,
    netCarbsG: macros.netCarbsG * factor,
    proteinG: macros.proteinG * factor,
    fatG: macros.fatG * factor,
    calories: macros.calories * factor,
  });
}

export function isSlowAbsorption(macros: Pick<Macros, "fatG" | "proteinG">) {
  return macros.fatG >= 25 || macros.proteinG >= 30;
}

export function startOfLocalDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function mealsForDay(meals: MealLog[], now: number) {
  const dayStart = startOfLocalDay(now);
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  return meals.filter((meal) => meal.createdAt >= dayStart && meal.createdAt < dayEnd);
}

export function sumMacros(meals: MealLog[]): Macros {
  return meals.reduce((acc, meal) => addMacros(acc, meal), EMPTY_MACROS);
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
