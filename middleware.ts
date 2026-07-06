import { NextRequest, NextResponse } from "next/server";

// Allow-all CORS for the API routes. Origin is "*" (no credentials), so any
// site can call these endpoints. Note: the routes are unauthenticated, so an
// open CORS policy means a public deployment's LLM-backed endpoints are callable
// from any origin — fine for local/dev, tighten `Access-Control-Allow-Origin`
// to specific origins before a public production launch if that matters.
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

export function middleware(request: NextRequest) {
  // Preflight: answer directly with 204 + CORS headers.
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
  }

  // Actual request: let it through and decorate the response.
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
