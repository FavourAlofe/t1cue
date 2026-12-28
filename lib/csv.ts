import type { MealLog } from "./types";

function csvEscape(value: string | number | null | undefined): string {
  let text = value === undefined || value === null ? "" : String(value);
  // Stop spreadsheets running text such as "=HYPERLINK(...)" as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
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

export function downloadText(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Give the browser time to start reading the file.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
