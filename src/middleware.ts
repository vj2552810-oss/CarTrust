import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "cartrust_session";

/**
 * Lightweight edge guard. This only checks for the presence of a session cookie —
 * it cannot validate the token against Postgres at the edge. Real authorisation
 * (session lookup, role checks, ownership checks) happens server-side in the
 * layout and in every server action / route handler.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSession) {
    if (pathname.startsWith("/dashboard")) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith("/inspector")) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
      const url = new URL("/admin/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Signed-in users should not see the auth screens again.
  if (hasSession && (pathname === "/login" || pathname === "/register")) {
    const destination = request.nextUrl.searchParams.get("next");
    if (destination && destination.startsWith("/") && !destination.startsWith("//")) {
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  void search;
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/inspector/:path*", "/admin/:path*", "/login", "/register"],
};
