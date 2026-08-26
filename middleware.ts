import { NextRequest, NextResponse } from "next/server";

const PUBLIC_API_PREFIXES = ["/api/auth/login", "/api/auth/student-login"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("token")?.value;

  const isApi = pathname.startsWith("/api/");
  const isPublicApi = PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p));

  if (isApi) {
    if (isPublicApi || token) return NextResponse.next();
    return NextResponse.json(
      { success: false, message: "Unauthorized", errors: [] },
      { status: 401 }
    );
  }

  const isProtectedPage = pathname.startsWith("/school") || pathname.startsWith("/student");
  if (isProtectedPage && !token) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/school/:path*", "/student/:path*", "/api/:path*"],
};
