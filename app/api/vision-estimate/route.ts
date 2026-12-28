import {
  clientKey,
  createRateLimiter,
  isSameOrigin,
  tooManyRequests,
} from "@/lib/rate-limit";
import { extractJsonObject, parseVisionEstimate, VISION_PROMPT } from "@/lib/vision";

export const maxDuration = 60;

const MAX_IMAGE_CHARS = 4_000_000;
const IMAGE_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const UPSTREAM_TIMEOUT_MS = 50_000;

// Each photo costs money, so limit each visitor and the server as a whole.
const perVisitor = createRateLimiter(5, 60_000);
const perVisitorHourly = createRateLimiter(30, 3_600_000);
const everyone = createRateLimiter(100, 3_600_000);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Not allowed." }, { status: 403 });
  }

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error:
          "Photo estimates need AI_API_KEY on the server. You can still enter macros manually.",
      },
      { status: 503 },
    );
  }

  const visitor = clientKey(request);
  for (const [check, key] of [
    [perVisitor, visitor],
    [perVisitorHourly, visitor],
    [everyone, "all"],
  ] as const) {
    const limit = check(key);
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_IMAGE_CHARS + 1000) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }

  let image: unknown;
  try {
    const body = (await request.json()) as { image?: unknown } | null;
    image = body?.image;
  } catch {
    return Response.json({ error: "Send a JSON body with an image." }, { status: 400 });
  }

  if (typeof image === "string" && image.length > MAX_IMAGE_CHARS) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }
  if (typeof image !== "string" || !IMAGE_PATTERN.test(image)) {
    return Response.json({ error: "Upload a food photo." }, { status: 400 });
  }

  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(
    /\/$/,
    "",
  );
  const model = process.env.AI_VISION_MODEL || "gpt-4o-mini";

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: VISION_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: "Estimate macros for this meal photo." },
              { type: "image_url", image_url: { url: image } },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      return Response.json(
        { error: "The vision service could not estimate that photo." },
        { status: 502 },
      );
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      return Response.json(
        { error: "The vision service returned an empty estimate." },
        { status: 502 },
      );
    }

    const estimate = parseVisionEstimate(extractJsonObject(content));
    return Response.json(estimate, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Could not estimate macros from that photo." },
      { status: 502 },
    );
  }
}
