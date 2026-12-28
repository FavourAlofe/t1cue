import { normalizeMacros, readMacro } from "./macros.ts";
import type { NutritionHit } from "./types";

export function mapUsdaFood(food: Record<string, unknown>): NutritionHit | null {
  const name = typeof food.description === "string" ? food.description : "";
  if (!name) return null;
  const nutrients = Array.isArray(food.foodNutrients) ? food.foodNutrients : [];
  const byId = new Map<number, number>();
  for (const nutrient of nutrients) {
    if (!nutrient || typeof nutrient !== "object") continue;
    const row = nutrient as Record<string, unknown>;
    const id = Number(row.nutrientId);
    const number = String(row.nutrientNumber ?? "");
    const value = readMacro(row.value ?? row.amount);
    if (value === null) continue;
    if (Number.isFinite(id)) byId.set(id, value);
    if (number === "203") byId.set(1003, value);
    if (number === "204") byId.set(1004, value);
    if (number === "205") byId.set(1005, value);
    if (number === "208") byId.set(1008, value);
    if (number === "269") byId.set(2000, value);
    if (number === "291") byId.set(1079, value);
  }

  return {
    id: `usda-${String(food.fdcId ?? name)}`,
    name,
    brand: typeof food.brandOwner === "string" ? food.brandOwner : undefined,
    source: "usda",
    servingLabel: "per 100 g",
    per100g: normalizeMacros({
      carbsG: byId.get(1005),
      sugarG: byId.get(2000),
      fiberG: byId.get(1079),
      proteinG: byId.get(1003),
      fatG: byId.get(1004),
      calories: byId.get(1008) ?? byId.get(2048) ?? byId.get(2047),
    }),
  };
}

export function mapOffProduct(product: Record<string, unknown>): NutritionHit | null {
  const name =
    (typeof product.product_name === "string" && product.product_name) ||
    (typeof product.generic_name === "string" && product.generic_name) ||
    "";
  if (!name) return null;
  const nutriments =
    product.nutriments && typeof product.nutriments === "object"
      ? (product.nutriments as Record<string, unknown>)
      : {};

  const fiberG = readMacro(nutriments.fiber_100g);

  return {
    id: `off-${String(product.code ?? name)}`,
    name,
    brand: Array.isArray(product.brands)
      ? product.brands.filter((item) => typeof item === "string").join(", ")
      : typeof product.brands === "string"
        ? product.brands
        : undefined,
    source: "off",
    servingLabel: "per 100 g",
    per100g: normalizeMacros({
      carbsG: nutriments.carbohydrates_100g,
      sugarG: nutriments.sugars_100g,
      fiberG,
      // Labels in many countries already leave fiber out of "carbohydrates".
      // Subtracting it again would understate net carbs, so leave it unknown.
      netCarbsG: fiberG === 0 ? undefined : null,
      proteinG: nutriments.proteins_100g,
      fatG: nutriments.fat_100g,
      calories: nutriments["energy-kcal_100g"],
    }),
  };
}
