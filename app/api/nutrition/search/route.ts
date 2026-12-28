import { mapOffProduct, mapUsdaFood } from "@/lib/nutrition";
import {
  clientKey,
  createRateLimiter,
  isSameOrigin,
  tooManyRequests,
} from "@/lib/rate-limit";
import type { NutritionHit } from "@/lib/types";

const UPSTREAM_TIMEOUT_MS = 8000;
const perVisitor = createRateLimiter(30, 60_000);

async function fetchHits(
  url: string,
  listKey: "foods" | "hits",
  map: (row: Record<string, unknown>) => NutritionHit | null,
): Promise<NutritionHit[] | null> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: { "User-Agent": "T1Cue/1.0 (https://t1cue.vercel.app)" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as Record<string, unknown>;
    const rows = Array.isArray(data[listKey]) ? data[listKey] : [];
    return rows
      .map((row) => map(row as Record<string, unknown>))
      .filter((hit): hit is NutritionHit => hit !== null);
  } catch {
    return null;
  }
}

/** POST keeps what people eat out of URLs, and so out of request logs. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Not allowed." }, { status: 403 });
  }
  const limit = perVisitor(clientKey(request));
  if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

  let query = "";
  try {
    const body = (await request.json()) as { query?: unknown } | null;
    if (typeof body?.query === "string") query = body.query.trim();
  } catch {
    return Response.json({ error: "Send a JSON body with a query." }, { status: 400 });
  }
  if (query.length < 2) {
    return Response.json({ error: "Enter at least 2 characters." }, { status: 400 });
  }
  if (query.length > 80) {
    return Response.json({ error: "Search is too long." }, { status: 400 });
  }

  const q = encodeURIComponent(query);
  const usdaKey = encodeURIComponent(process.env.USDA_API_KEY || "DEMO_KEY");
  const [usda, off] = await Promise.all([
    fetchHits(
      `https://api.nal.usda.gov/fdc/v1/foods/search?query=${q}&pageSize=8&api_key=${usdaKey}`,
      "foods",
      mapUsdaFood,
    ),
    fetchHits(
      `https://search.openfoodfacts.org/search?q=${q}&page_size=8`,
      "hits",
      mapOffProduct,
    ),
  ]);

  if (usda === null && off === null) {
    return Response.json(
      { error: "Food search is unavailable right now. Enter macros manually." },
      { status: 502 },
    );
  }
  return Response.json({ results: [...(usda ?? []), ...(off ?? [])] });
}
