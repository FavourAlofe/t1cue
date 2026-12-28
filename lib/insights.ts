import type { MealCategory, MealLog } from "./types";

export type CategoryInsight = {
  category: MealCategory;
  averageWaitMinutes: number;
  sampleSize: number;
};

export function smoothWaitInsights(meals: MealLog[]): CategoryInsight[] {
  const groups = new Map<MealCategory, number[]>();

  for (const meal of meals) {
    if (meal.outcome !== "Smooth" || meal.waitMinutes === undefined) continue;
    const list = groups.get(meal.category) ?? [];
    list.push(meal.waitMinutes);
    groups.set(meal.category, list);
  }

  return [...groups.entries()]
    .map(([category, waits]) => ({
      category,
      averageWaitMinutes:
        Math.round((waits.reduce((sum, n) => sum + n, 0) / waits.length) * 10) /
        10,
      sampleSize: waits.length,
    }))
    .sort((a, b) => a.category.localeCompare(b.category));
}
