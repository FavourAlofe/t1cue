import { mapOffProduct, mapUsdaFood } from "@/lib/nutrition";
import type { NutritionHit } from "@/lib/types";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return Response.json({ error: "Enter at least 2 characters." }, { status: 400 });
  }
  if (query.length > 80) {
    return Response.json({ error: "Search is too long." }, { status: 400 });
  }

  const usdaHits: NutritionHit[] = [];
  const offHits: NutritionHit[] = [];
  const usdaKey = process.env.USDA_API_KEY || "DEMO_KEY";

  const usdaPromise = fetch(
    `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&pageSize=8&api_key=${encodeURIComponent(usdaKey)}`,
    { cache: "no-store" },
  )
    .then(async (response) => {
      if (!response.ok) return;
      const data = (await response.json()) as { foods?: Record<string, unknown>[] };
      for (const food of data.foods ?? []) {
        const hit = mapUsdaFood(food);
        if (hit) usdaHits.push(hit);
      }
    })
    .catch(() => undefined);

  const offPromise = fetch(
    `https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&page_size=8`,
    {
      cache: "no-store",
      headers: { "User-Agent": "T1Cue/0.1 (wellness journal)" },
    },
  )
    .then(async (response) => {
      if (!response.ok) return;
      const data = (await response.json()) as { hits?: Record<string, unknown>[] };
      for (const product of data.hits ?? []) {
        const hit = mapOffProduct(product);
        if (hit) offHits.push(hit);
      }
    })
    .catch(() => undefined);

  await Promise.all([usdaPromise, offPromise]);

  return Response.json(
    {
      results: [...usdaHits, ...offHits].slice(0, 16),
      usdaEnabled: true,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
