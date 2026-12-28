import type { MealLog } from "./types";

function csvEscape(value: string | number | undefined): string {
  const text = value === undefined ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function mealsToCsv(meals: MealLog[]): string {
  const headers = [
    "id",
    "createdAt",
    "name",
    "category",
    "source",
    "carbsG",
    "sugarG",
    "fiberG",
    "netCarbsG",
    "proteinG",
    "fatG",
    "calories",
    "waitMinutes",
    "outcome",
    "notes",
  ];

  const rows = meals.map((meal) =>
    [
      meal.id,
      new Date(meal.createdAt).toISOString(),
      meal.name,
      meal.category,
      meal.source,
      meal.carbsG,
      meal.sugarG,
      meal.fiberG,
      meal.netCarbsG,
      meal.proteinG,
      meal.fatG,
      meal.calories,
      meal.waitMinutes ?? "",
      meal.outcome ?? "",
      meal.notes ?? "",
    ]
      .map(csvEscape)
      .join(","),
  );

  return [headers.join(","), ...rows].join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
