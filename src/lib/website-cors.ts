const DEFAULT_ALLOWED_ORIGINS =
  "https://iskillspot.com,https://www.iskillspot.com";

/**
 * Shared CORS helper for marketing-website endpoints (/api/enroll, /api/courses).
 * Allows configured ENROLL_ALLOWED_ORIGIN values (defaulting to apex + www),
 * plus localhost / 127.0.0.1 outside production.
 */
export function allowedWebsiteOrigin(request: Request): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const configured = (
    process.env.ENROLL_ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGINS
  )
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (configured.includes(origin)) return origin;
  if (
    process.env.NODE_ENV !== "production" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    return origin;
  }
  return null;
}

export function websiteCorsHeaders(
  request: Request,
  methods: string,
): Headers {
  const headers = new Headers();
  const origin = allowedWebsiteOrigin(request);
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  headers.set("Access-Control-Allow-Methods", methods);
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  return headers;
}
