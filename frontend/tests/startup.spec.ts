import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

async function register(page: Page) {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires an isolated test database.");
  const username = "qa" + randomUUID().slice(0, 8);
  const data = { username, email: username + "@example.com", password: randomUUID() };
  expect((await page.request.post("/api/authenticate/register", { data })).ok()).toBe(true);
  return data;
}

test("startup is account-specific and preserves PWA shortcuts and deep links", async ({ page, context }) => {
  const account = await register(page);
  const manifest = await (await page.request.get("/manifest.json")).json();
  const select = page.getByRole("button", { name: "When QuillPocket opens" });
  await page.goto("/settings");
  await expect(page.getByRole("tab", { name: "General" })).toHaveAttribute("aria-selected", "true");
  await expect(select).toHaveText("My Tasks");
  for (const [label, path] of [["Tags", "/tags"], ["My Tasks", "/my-task"], ["Calendar", "/calendar"], ["Notes", "/notes"]]) {
    await select.click();
    await page.getByRole("option", { name: label, exact: true }).click();
    await page.goto(manifest.start_url);
    await expect(page).toHaveURL(path);
    await page.goto("/settings");
    await expect(select).toHaveText(label);
  }
  for (const { url } of manifest.shortcuts) {
    await page.goto(url);
    await expect(page).toHaveURL(url);
  }
  await page.goto("/tags?view=all");
  await page.reload();
  await expect(page).toHaveURL("/tags?view=all");
  await page.request.post("/api/logout");
  await register(page);
  await page.goto("/");
  await expect(page).toHaveURL("/my-task");
  await page.request.post("/api/logout");
  await page.goto("/auth");
  await page.getByPlaceholder("Username").fill(account.username);
  await page.getByPlaceholder("Password").fill(account.password);
  await page.getByRole("button", { name: "Login Now" }).click();
  await expect(page).toHaveURL("/notes");
  const pref = (await context.cookies()).find(c => c.name.startsWith("nq-start-"))!;
  await context.addCookies([{ ...pref, value: "//invalid.example" }]);
  await page.goto("/");
  await expect(page).toHaveURL("/my-task");
});

for (const width of [390, 1440]) {
  test("task editor dismisses and reopens cleanly at " + width, async ({ page }) => {
    await register(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/my-task");
    const add = page.getByRole("button", { name: "Add New Task" });
    const editor = page.getByRole("region", { name: "Task editor" });
    const title = editor.getByLabel("Title", { exact: true });
    for (const action of ["outside", "Close task editor", "Close"]) {
      if (action === "Close") await page.emulateMedia({ reducedMotion: "reduce" });
      await add.click();
      await expect(title).toHaveValue("");
      await title.fill("Draft");
      if (action === "outside") {
        await page.mouse.click(10, 10);
      } else {
        await editor.getByRole("button", { name: action, exact: true }).click();
      }
      await expect(editor.getByRole("alert")).toContainText("Discard unsaved changes?");
      await editor.getByRole("button", { name: "Discard", exact: true }).click();
      await expect(editor).toHaveCount(0);
    }
  });
}

test("standalone launch on a touch screen respects startup and hides install prompts", async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL, isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 },
  });
  try {
    await register(page);
    // Simulate the iOS home screen signal in Chromium.
    await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    await page.goto("/settings");
    await page.getByRole("button", { name: "When QuillPocket opens" }).tap();
    await page.getByRole("option", { name: "Notes" }).tap();
    await page.goto("/");
    await expect(page).toHaveURL("/notes");
    await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt")));
    await expect(page.getByText("Install QuillPocket")).toHaveCount(0);
    await page.goto("/my-task");
    await page.getByRole("button", { name: "Add New Task" }).tap();
    await page.getByRole("button", { name: "Close task editor" }).tap();
    await expect(page.getByRole("region", { name: "Task editor" })).toHaveCount(0);
  } finally {
    await page.context().close();
  }
});

test("standalone sign-in uses autofilled credentials and persists through relaunch", async ({ page, context }) => {
  const account = await register(page);
  await page.request.post("/api/logout");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "display-mode", value: "standalone" }],
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const manifest = await (await page.request.get("/manifest.json")).json();
  expect(manifest.id).toBe("/");
  await page.goto(manifest.start_url);
  await expect(page).toHaveURL("/auth");
  await page.goto("/");
  await expect(page).toHaveURL("/auth");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.locator('[name="username"]').fill(account.username);
  const password = page.locator('[name="password"]');
  await password.fill("old password");
  await password.evaluate((input: HTMLInputElement, value) => {
    input.value = value;
  }, account.password);
  await page.getByRole("button", { name: "Login Now" }).click();
  await expect(page).toHaveURL("/my-task");
  const reopened = await context.newPage();
  await reopened.goto(manifest.start_url);
  await expect(reopened).toHaveURL("/my-task");
  await reopened.request.post("/api/logout");
  await reopened.goto("/my-task");
  await expect(reopened).toHaveURL("/auth");
});
