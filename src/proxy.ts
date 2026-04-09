import { type NextRequest, NextResponse } from "next/server";

/**
 * Lightweight auth cookie check — UX optimization only, not a security boundary.
 * The actual auth validation happens in requireAuth() server components.
 * This just avoids full server component execution for unauthenticated requests.
 */

const AUTH_COOKIE_NAME = "egflm.session_token";

export function proxy(request: NextRequest) {
  const hasSession =
    request.cookies.has(AUTH_COOKIE_NAME) ||
    request.cookies.has(`__Secure-${AUTH_COOKIE_NAME}`);

  if (!hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
