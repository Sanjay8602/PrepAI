type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Small per-process guard for guest MVP deployments; use Redis for multi-instance limits. */
export function rateLimitResponse(req: Request, limit = 20, windowMs = 60_000) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = req.headers.get("x-real-ip") || forwarded || "local";
  const key = `${new URL(req.url).pathname}:${address}`;
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > 2_000) {
    for (const [entry, value] of buckets) if (value.resetAt <= now) buckets.delete(entry);
  }
  if (bucket.count <= limit) return null;
  return Response.json({ error: "Too many requests. Please wait a minute and try again." }, {
    status: 429,
    headers: { "Retry-After": String(Math.ceil((bucket.resetAt - now) / 1000)) },
  });
}
