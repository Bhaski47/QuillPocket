import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { siteUrl } from "@/constants/site";

const publicActions = new Set([
  "authenticate/login", "authenticate/register", "authenticate/forgot-password",
  "authenticate/verify-otp", "authenticate/reset-password",
]);
const privateActions = new Set([
  "GET notes", "PUT notes", "POST notes/delete", "POST notes/search", "POST notes/read",
  "GET notes/session", "POST notes/move", "POST notes/purge",
  "POST todos/addTodo", "POST todos/updateTodo", "POST todos/deleteTodo", "POST todos/moveToNote",
  "POST calendar/getCalendarDetails", "PUT user/updateUserDetails", "DELETE user/deleteUser",
]);

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

function reply(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function handle(request: NextRequest, context: RouteContext<"/api/[...path]">) {
  const path = (await context.params).path.join("/");
  const method = request.method;
  const origin = request.headers.get("origin");
  // TLS can terminate at the hosting proxy. Only accept the configured HTTPS
  // origin when the request also addresses that exact host.
  const host = request.headers.get("host");
  const sameSite = origin === siteUrl && siteUrl === "https://" + host;
  if ((origin && origin !== request.nextUrl.protocol + "//" + host && !sameSite)
      || request.headers.get("sec-fetch-site") === "cross-site") {
    return reply("Cross-site request denied", 403);
  }

  if (path === "logout" && method === "POST") {
    const response = reply("Logged out", 200);
    response.cookies.set("token", "", { ...cookieOptions, maxAge: 0 });
    return response;
  }
  const isPublic = method === "POST" && publicActions.has(path);
  if (!isPublic && !privateActions.has(method + " " + path)) return reply("Not found", 404);
  const hasBody = method !== "DELETE" && method !== "GET";
  if (hasBody && request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply("JSON required", 415);
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  if (!isPublic) {
    const token = request.cookies.get("token")?.value;
    if (!token) return reply("Sign in required", 401);
    // Bind an already-open Notes tab to its original account. Spring still
    // derives ownership exclusively from the signed token.
    const account = request.headers.get("X-NoteQuick-Account");
    if ((path === "notes" || path.startsWith("notes/")) && (account || path === "notes/session")) {
      try {
        const { payload } = await jwtVerify(token, Buffer.from(process.env.JWT_SECRET!, "base64"), {
          algorithms: ["HS256"], requiredClaims: ["exp", "userId"],
        });
        if (payload.userId !== account) return reply("Account changed", 412);
        if (path === "notes/session") return reply("Session active", 200);
      } catch {
        return reply("Sign in required", 401);
      }
    }
    headers.set("Authorization", "Bearer " + token);
  }

  const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
  try {
    const upstream = await fetch(api + "/" + path, {
      method, headers, cache: "no-store", redirect: "error",
      body: hasBody ? await request.text() : undefined,
      signal: AbortSignal.timeout(20000),
    });
    const data = await upstream.json();
    if (upstream.status >= 500) return reply("Service unavailable", 502);
    if (!upstream.ok) return reply(data.message || "Request failed", upstream.status);
    if (path === "authenticate/login" || path === "authenticate/register") {
      const secret = process.env.JWT_SECRET;
      if (!secret || !data.other_message) return reply("Session unavailable", 502);
      const { payload } = await jwtVerify(data.other_message, Buffer.from(secret, "base64"), {
        algorithms: ["HS256"], requiredClaims: ["exp", "userId"],
      });
      const response = reply("Signed in", 200);
      response.cookies.set("token", data.other_message, {
        ...cookieOptions, expires: new Date(payload.exp! * 1000),
      });
      return response;
    }
    const response = NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
    if (path === "user/deleteUser") response.cookies.set("token", "", { ...cookieOptions, maxAge: 0 });
    return response;
  } catch {
    return reply("Could not complete the request", 502);
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
