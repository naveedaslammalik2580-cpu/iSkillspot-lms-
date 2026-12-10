import { websiteCourseCatalog } from "@/lib/website-catalog";
import { websiteCorsHeaders } from "@/lib/website-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function corsHeaders(request: Request): Headers {
  return websiteCorsHeaders(request, "GET, OPTIONS");
}

function json(request: Request, body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: corsHeaders(request) });
}

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: Request) {
  try {
    return json(request, await websiteCourseCatalog());
  } catch {
    return json(
      request,
      { courses: [], error: "Course catalog is temporarily unavailable." },
      500,
    );
  }
}
