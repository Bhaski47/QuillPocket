import { expect, test } from "@playwright/test";
import { SignJWT } from "jose";

const baseURL = process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000";
test.use({ baseURL, launchOptions: { executablePath: process.env.CHROMIUM_PATH } });

test("guests can explore a sample workspace and open signup or login", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) calls.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator(".app-sidebar")).toHaveCount(0);
  await page.getByRole("button", { name: "My Tasks" }).click();
  await page.getByRole("checkbox", { name: "Download the trail map" }).first().check();
  expect(calls).toEqual([]);
  await page.getByRole("link", { name: "Get started" }).first().click();
  await expect(page).toHaveURL("/auth?mode=signup");
  await expect(page.getByPlaceholder("Email")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/");
  await page.getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL("/auth");
  await expect(page.getByRole("button", { name: "Login Now" })).toBeVisible();
});

test("private routes require login and stale cookies are cleared", async ({ context, request }) => {
  for (const path of ["/notes", "/calendar", "/settings", "/tags", "/my-task"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, baseURL).pathname).toBe("/auth");
  }
  expect((await request.get("/api/notes")).status()).toBe(401);
  await context.addCookies([{ name: "token", value: "invalid", url: baseURL }]);
  expect((await context.request.get("/", { maxRedirects: 0 })).status()).toBe(200);
  expect((await context.cookies()).some((cookie) => cookie.name === "token")).toBe(false);
});

test("verified sessions retain the startup page on home and auth", async ({ context }) => {
  const secret = process.env.QUILLPOCKET_TEST_JWT_SECRET;
  test.skip(
    !secret || new URL(baseURL).hostname !== "127.0.0.1",
    "Use an isolated local server with a test JWT secret.",
  );
  const value = await new SignJWT({ userId: "test" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("2m")
    .sign(Buffer.from(secret!, "base64"));
  await context.addCookies([
    { name: "token", value, url: baseURL },
    { name: "nq-start-test", value: "/calendar", url: baseURL },
  ]);
  for (const path of ["/", "/auth", "/auth?mode=signup"]) {
    const response = await context.request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, baseURL).pathname).toBe("/calendar");
  }
});

test("the homepage is indexable and the only sitemap entry", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("QuillPocket – Notes, Tasks & Calendar in One Place");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /^Capture ideas, organize notes/,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
  const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!).href;
  expect(canonical).toMatch(/^https?:\/\/[^/]+\/$/);
  const json = await page.locator('script[type="application/ld+json"]').innerText();
  expect(JSON.parse(json)).toMatchObject({ "@type": "WebApplication", url: canonical });
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<loc>.*?<\/loc>/g)).toEqual([`<loc>${canonical}</loc>`]);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain("Disallow: /api/");
  expect(robots).toContain(`Sitemap: ${canonical}sitemap.xml`);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image!);
  const png = await (await request.get(new URL(image!).pathname)).body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});
