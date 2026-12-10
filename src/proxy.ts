import { NextResponse, type NextRequest } from "next/server";

/**
 * Quick check for admin pages: no session cookie → go to the login page.
 * (The real permission check happens on the server in every admin page/action.)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!request.cookies.get("vd_admin")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
