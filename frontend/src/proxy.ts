import { NextRequest, NextResponse } from "next/server";
import { startupCookie, startupPath } from "@/constants/startup";
import { generalCookie, lastPageCookie, parseGeneral } from "@/constants/general";
import { jwtVerify } from "jose";

function redirect(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const secret = process.env.JWT_SECRET;
  const isAuth = request.nextUrl.pathname === "/auth";
  let userId: string | undefined;

  if (token && secret) {
    try {
      // Spring signs with the decoded bytes of the shared Base64 key.
      const { payload } = await jwtVerify(token, Buffer.from(secret, "base64"), {
        algorithms: ["HS256"],
        requiredClaims: ["exp", "userId"],
      });
      if (typeof payload.userId === "string") userId = payload.userId;
    } catch {
      // Clear invalid or expired sessions below.
    }
  }

  if (userId) {
    if (!isAuth && request.nextUrl.pathname !== "/") return NextResponse.next();
    const preferences = parseGeneral(request.cookies.get(generalCookie(userId))?.value);
    const last = preferences.remember ? request.cookies.get(lastPageCookie(userId))?.value : undefined;
    const path = startupPath(last ?? request.cookies.get(startupCookie(userId))?.value);
    return redirect(request, path);
  }

  const response = isAuth || request.nextUrl.pathname === "/"
    ? NextResponse.next()
    : redirect(request, "/auth");
  if (token) response.cookies.delete("token");
  return response;
}

export const config = {
  matcher: ["/", "/auth", "/my-task/:path*", "/calendar/:path*", "/settings/:path*", "/tags/:path*", "/notes/:path*"],
};
