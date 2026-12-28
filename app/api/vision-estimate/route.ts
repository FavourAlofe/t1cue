import { extractJsonObject, parseVisionEstimate, VISION_PROMPT } from "@/lib/vision";

export const maxDuration = 60;

const MAX_IMAGE_CHARS = 6_000_000;

export async function POST(request: Request) {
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

  let image: unknown;
  try {
    const body = (await request.json()) as { image?: unknown };
    image = body.image;
  } catch {
    return Response.json({ error: "Send a JSON body with an image." }, { status: 400 });
  }

  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    return Response.json({ error: "Upload a food photo." }, { status: 400 });
  }
  if (image.length > MAX_IMAGE_CHARS) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }

  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(
    /\/$/,
    "",
  );
  const model = process.env.AI_VISION_MODEL || "gpt-4o-mini";

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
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
