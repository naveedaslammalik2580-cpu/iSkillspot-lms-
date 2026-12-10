import { revalidatePath } from "next/cache";
import {
  websiteEnrollCourses,
  submitWebsiteEnrollment,
} from "@/lib/website-enroll";
import { websiteCorsHeaders } from "@/lib/website-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function corsHeaders(request: Request): Headers {
  return websiteCorsHeaders(request, "GET, POST, OPTIONS");
}

function json(request: Request, body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: corsHeaders(request) });
}

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: Request) {
  try {
    return json(request, await websiteEnrollCourses());
  } catch {
    return json(
      request,
      {
        admissionsOpen: false,
        courses: [],
        error: "Enrollment is temporarily unavailable. Please try again later.",
      },
      500,
    );
  }
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json(request, { ok: false, error: "Invalid request body." }, 400);
  }
  // Same posture as src/lib/auth/public-limit.ts: only a header the
  // deployment's trusted proxy overwrites is trusted for the client IP.
  const ipHeader = process.env.AUTH_TRUSTED_IP_HEADER;
  const clientKey = ipHeader
    ? request.headers.get(ipHeader)?.split(",")[0]?.trim() || "unknown"
    : "unconfigured-proxy";
  try {
    const result = await submitWebsiteEnrollment(raw, clientKey);
    if (result.status === 201) {
      revalidatePath("/admin/admissions");
    }
    return json(request, result.body, result.status);
  } catch {
    return json(
      request,
      { ok: false, error: "Unable to complete this request. Please try again." },
      500,
    );
  }
}
