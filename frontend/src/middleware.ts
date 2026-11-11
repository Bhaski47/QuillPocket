import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const PUBLIC_ROUTES = ["/auth", "/api/set-token", "/api/logout"];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  let isValidToken = false;

  if (token) {
    try {
      const secret = process.env.JWT_SECRET;
      if (secret) {
        const encodedSecret = new TextEncoder().encode(secret);
        await jwtVerify(token, encodedSecret);
      }
      // If no JWT_SECRET is configured, treat a present token as valid
      // (the backend will reject expired tokens on API calls anyway)
      isValidToken = true;
    } catch {
      // Token is expired or malformed — clear it
      const authUrl = request.nextUrl.clone();
      authUrl.pathname = "/auth";
      const response = NextResponse.redirect(authUrl);
      response.cookies.set({
        name: "token",
        value: "",
        maxAge: 0,
        path: "/",
        expires: new Date(0),
        sameSite: "lax",
      });
      return response;
    }
  }

  // Logged-in user visiting "/" or "/auth" → send them to the app
  if (isValidToken && (pathname === "/" || isPublicRoute(pathname))) {
    const appUrl = request.nextUrl.clone();
    appUrl.pathname = "/my-task";
    return NextResponse.redirect(appUrl);
  }

  // Not logged in, visiting a protected route → send to login
  if (!isValidToken && !isPublicRoute(pathname) && pathname !== "/") {
    const authUrl = request.nextUrl.clone();
    authUrl.pathname = "/auth";
    return NextResponse.redirect(authUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|favicon\\.svg|icons|logo-light\\.svg|logo-dark\\.svg|apple-icon\\.png|.*\\.png|.*\\.svg|sw\\.js|manifest\\.json|offline).*)",
  ],
};
