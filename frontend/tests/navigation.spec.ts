import { expect, test } from "@playwright/test";

const baseURL = process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000";
const username = process.env.QUILLPOCKET_TEST_USER;
const password = process.env.QUILLPOCKET_TEST_PASSWORD;

test.use({
  baseURL,
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

test("page titles, sidebar alignment and responsive settings tabs", async ({ page }) => {
  test.skip(!username || !password, "Set QUILLPOCKET_TEST_USER and QUILLPOCKET_TEST_PASSWORD for a test account.");
  await page.goto("/settings");
  await expect(page).toHaveURL("/auth");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("Username").fill(username!);
  await page.getByPlaceholder("Password").fill(password!);
  await page.getByRole("button", { name: "Login Now" }).click();
  await expect(page).toHaveTitle("Tasks | QuillPocket");
  const brand = page.locator("aside").getByText("QuillPocket", { exact: true });
  const textTop = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().top;
  };
  const checkAlignment = async (title: string | RegExp) => {
    const heading = page.getByRole("heading", { level: 1, name: title, exact: true });
    await expect(heading).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    for (const width of [1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const offset = await brand.evaluate(textTop) - await heading.evaluate(textTop);
      expect(Math.abs(offset), `${title} at ${width}px`).toBeLessThanOrEqual(16);
    }
  };
  await checkAlignment("My Tasks");
  const mobileHeader = page.locator("header").filter({ hasText: "QuillPocket" });
  for (const width of [320, 390, 458]) {
    await page.setViewportSize({ width, height: 800 });
    const mobileBrand = mobileHeader.getByText("QuillPocket", { exact: true });
    const top = await mobileBrand.evaluate(textTop);
    const logo = await mobileHeader.locator("svg").first().boundingBox();
    await page.getByRole("button", { name: "Open sidebar" }).click();
    await expect(brand).toBeInViewport();
    await expect.poll(() => page.locator("aside svg").first().boundingBox()).toEqual(logo);
    expect(await brand.evaluate(textTop)).toBe(top);
    await page.getByRole("button", { name: "Close sidebar" }).click();
    await expect(brand).not.toBeInViewport();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/notes");
  await expect(page).toHaveTitle("Notes | QuillPocket");
  await checkAlignment("Notes");
  await page.goto("/tags");
  await expect(page).toHaveTitle("Tags | QuillPocket");
  await checkAlignment("Tags");
  await page.goto("/calendar");
  await expect(page).toHaveTitle("Calendar | QuillPocket");
  await checkAlignment(/\d{4} \/ W\d+$/);
  await page.goto("/settings");
  await expect(page).toHaveTitle("Settings | QuillPocket");
  await checkAlignment("Settings");
  await page.getByRole("tab", { name: "Details" }).click();
  const profile = page.getByRole("region", { name: "Public Profile" });
  const link = profile.getByRole("link");
  const copy = profile.getByRole("button", { name: "Copy public profile URL" });
  await expect(link).toHaveAttribute("href", /^https:\/\/quillpocket\.vercel\.app\/user\/.+/);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (url: string) => sessionStorage.setItem("test-copy", url) },
    });
  });
  await copy.click();
  await expect(copy).toHaveText("Copied");
  expect(await page.evaluate(() => sessionStorage.getItem("test-copy"))).toBe(await link.getAttribute("href"));

  const tabs = page.getByRole("tablist", { name: "Settings" });
  for (const width of [1280, 458, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of ["General", "Details", "Personal", "Appearance", "Notes", "Account"]) {
      const tab = tabs.getByRole("tab", { name, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(tab).toBeInViewport();
      await expect(page.locator(".settings-panel").getByText(name, { exact: true })).toHaveCount(0);
      if (name === "Details") await expect(copy).toBeInViewport({ ratio: 1 });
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
