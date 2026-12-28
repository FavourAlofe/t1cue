type Bucket = { count: number; resetAt: number };

const MAX_KEYS = 5000;

/**
 * Fixed-window counter held in this server instance's memory. It slows casual
 * abuse with no extra service. It is not shared between instances, so the
 * Vercel Firewall rule in the README is the real limit.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, Bucket>();

  return function check(key: string, now = Date.now()) {
    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      if (buckets.size >= MAX_KEYS) {
        for (const [id, bucket] of buckets) {
          if (bucket.resetAt <= now) buckets.delete(id);
        }
        if (buckets.size >= MAX_KEYS) buckets.clear();
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    current.count += 1;
    return {
      allowed: current.count <= limit,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  };
}

/** Vercel sets these headers itself, so a visitor cannot forge them there. */
export function clientKey(request: Request): string {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/** Blocks other websites from using these endpoints through a visitor's browser. */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export function tooManyRequests(retryAfterSeconds: number) {
  return Response.json(
    { error: "Too many requests. Please wait a moment, or enter macros manually." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}
