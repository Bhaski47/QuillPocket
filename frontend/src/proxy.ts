import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  const secret = process.env.JWT_SECRET;
  const isAuth = request.nextUrl.pathname === "/auth";
  let valid = false;

  if (token && secret) {
    try {
      // Spring signs with the decoded bytes of the shared Base64 key.
      await jwtVerify(token, Buffer.from(secret, "base64"), {
        algorithms: ["HS256"],
        requiredClaims: ["exp", "userId"],
      });
      valid = true;
    } catch {
      // Clear invalid or expired sessions below.
    }
  }

  if (valid) {
    return isAuth || request.nextUrl.pathname === "/"
      ? NextResponse.redirect(new URL("/my-task", request.url))
      : NextResponse.next();
  }

  const response = isAuth
    ? NextResponse.next()
    : NextResponse.redirect(new URL("/auth", request.url));
  if (token) response.cookies.delete("token");
  return response;
}

export const config = {
  matcher: ["/", "/auth", "/my-task/:path*", "/calendar/:path*", "/settings/:path*", "/tags/:path*", "/notes/:path*"],
};
