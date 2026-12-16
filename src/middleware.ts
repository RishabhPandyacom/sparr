import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

/**
 * Only run where the session matters: the authenticated app and the auth
 * screens. Public marketing pages skip it entirely, so they stay statically
 * rendered and served from the CDN with no auth round-trip.
 */
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/signup",
    "/forgot-password",
    "/auth/:path*",
  ],
};
