import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});

test("shows a single login success toast after the configured startup redirect", async ({ page }) => {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires an isolated database.");
  const username = "login" + randomUUID().slice(0, 8);
  const password = randomUUID();
  expect((await page.request.post("/api/authenticate/register", {
    data: { username, password, email: username + "@example.test" },
  })).ok()).toBeTruthy();
  await page.goto("/settings");
  await page.getByRole("button", { name: "When QuillPocket opens" }).click();
  await page.getByRole("option", { name: "Notes", exact: true }).click();
  expect((await page.request.post("/api/logout")).ok()).toBeTruthy();

  await page.goto("/auth");
  await page.locator('[name="username"]').pressSequentially(username);
  const passwordField = page.locator('[name="password"]');
  await passwordField.fill("incorrect-password");
  await passwordField.press("Enter");
  await expect(page.locator(".app-toast").filter({ hasText: "Incorrect username or password." })).toBeVisible();
  await passwordField.fill(password);
  await passwordField.press("Enter");
  await expect(page).toHaveURL("/notes");
  const notice = page.locator(".app-toast").filter({ hasText: "Login successful" });
  await expect(notice).toHaveCount(1);
  await expect(notice).toBeInViewport();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Notes", exact: true })).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test("login validation, network failure and server failure show readable feedback", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/auth");
  const submit = page.getByRole("button", { name: "Login Now" });
  await submit.click();
  await submit.click();
  const usernameError = page.locator(".app-toast").filter({ hasText: "Please enter your username" });
  await expect(usernameError).toHaveCount(1);
  await expect(usernameError).toBeInViewport();
  await page.locator('[name="username"]').fill("case-check");
  await submit.click();
  await expect(page.locator(".app-toast").filter({ hasText: "Please enter your password" })).toBeVisible();
  await page.locator('[name="password"]').fill("disposable-password");
  const login = "**/api/authenticate/login";
  await page.route(login, (route) => route.abort(), { times: 1 });
  await submit.click();
  await expect(page.locator(".app-toast").filter({ hasText: "Connection failed" })).toBeInViewport();
  await page.route(login, (route) => route.fulfill({
    status: 503,
    json: { message: "Internal details" },
  }), { times: 1 });
  await submit.click();
  await expect(page.locator(".app-toast").filter({ hasText: "Something went wrong." })).toBeVisible();
  await expect(page.getByText("Internal details")).toHaveCount(0);
  await expect(submit).toBeEnabled();
});

test("logout reports failure and shows success once after redirect", async ({ page }) => {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires an isolated database.");
  const username = "logout" + randomUUID().slice(0, 8);
  expect((await page.request.post("/api/authenticate/register", {
    data: { username, password: randomUUID(), email: username + "@example.test" },
  })).ok()).toBeTruthy();
  await page.goto("/my-task");
  const openSidebar = page.getByRole("button", { name: "Open sidebar" });
  await openSidebar.click();
  const logout = page.getByRole("button", { name: "Log Out", exact: true });
  const confirm = page.getByRole("dialog").getByRole("button", { name: "Log Out" });
  await logout.click();
  await page.route("**/api/logout", route => route.fulfill({ status: 503 }), { times: 1 });
  await confirm.click();
  await expect(page.locator(".app-toast").filter({ hasText: "Logout Failed" })).toBeVisible();
  await expect(page).toHaveURL("/my-task");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await logout.click();
  await confirm.click();
  await expect(page).toHaveURL("/auth");
  const success = page.locator(".app-toast").filter({ hasText: "Logout successful" });
  await expect(success).toHaveCount(1);
  await expect(success).toBeInViewport();
  await page.reload();
  await expect(page.getByRole("button", { name: "Login Now" })).toBeVisible();
  await expect(success).toHaveCount(0);
});

test("login follows a panned keyboard viewport and restores the original layout", async ({ page }) => {
  await page.goto("/auth");
  const password = page.locator('[name="password"]');
  const panel = page.locator(".auth-panel");
  const original = await panel.boundingBox();
  await password.tap();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, {
      height: { configurable: true, value: 350 },
      offsetTop: { configurable: true, value: 85 },
    });
    viewport.dispatchEvent(new Event("resize"));
  });
  await expect(panel).toHaveCSS("height", "350px");
  await expect(password).toBeFocused();
  for (const field of [password.locator(".."), page.getByRole("button", { name: "Login Now" })]) {
    const bounds = (await field.boundingBox())!;
    expect(bounds.y).toBeGreaterThan(85);
    expect(bounds.y + bounds.height).toBeLessThan(435);
  }
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Reflect.deleteProperty(viewport, "height");
    Reflect.deleteProperty(viewport, "offsetTop");
    viewport.dispatchEvent(new Event("resize"));
  });
  await expect.poll(() => panel.boundingBox()).toEqual(original);
});
