import { expect, test } from "@playwright/test";

const baseURL = process.env.NOTEQUICK_TEST_URL ?? "http://127.0.0.1:3000";
const username = process.env.NOTEQUICK_TEST_USER;
const password = process.env.NOTEQUICK_TEST_PASSWORD;

test.use({
  baseURL,
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

test("page titles and responsive settings tabs", async ({ page }) => {
  test.skip(!username || !password, "Set NOTEQUICK_TEST_USER and NOTEQUICK_TEST_PASSWORD for a test account.");
  await page.goto("/settings");
  await expect(page).toHaveURL("/auth");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("Username").fill(username!);
  await page.getByPlaceholder("Password").fill(password!);
  await page.getByRole("button", { name: "Login Now" }).click();
  await expect(page).toHaveTitle("Tasks | NoteQuick");
  await page.goto("/calendar");
  await expect(page).toHaveTitle("Calendar | NoteQuick");
  await page.goto("/settings");
  await expect(page).toHaveTitle("Settings | NoteQuick");

  const tabs = page.getByRole("tablist", { name: "Settings" });
  for (const width of [1280, 458, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of ["Details", "Personal", "Appearance", "Account"]) {
      const tab = tabs.getByRole("tab", { name, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(tab).toBeInViewport();
    }
    const overflow = await tabs.evaluate((el) => ({
      vertical: el.scrollHeight - el.clientHeight,
      horizontal: el.scrollWidth - el.clientWidth,
      page: document.documentElement.scrollWidth - window.innerWidth,
    }));
    expect(overflow.vertical).toBe(0);
    expect(overflow.page).toBe(0);
    if (width === 320) expect(overflow.horizontal).toBeGreaterThan(0);
  }

  const logout = await page.request.post("/api/logout", { maxRedirects: 0 });
  expect(logout.status()).toBe(200);
  await page.goto("/my-task");
  await expect(page).toHaveURL("/auth");
});
