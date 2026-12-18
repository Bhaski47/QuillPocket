import { expect, test, type Page } from "@playwright/test";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

async function checkAutofill(page: Page, selector: string) {
  const input = page.locator(selector);
  await expect(input).toBeVisible();
  const original = await input.evaluate((el) => ({
    text: getComputedStyle(el).color,
    surface: getComputedStyle(el.closest(".auth-panel") ?? el).backgroundColor,
  }));
  const session = await page.context().newCDPSession(page);
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  const { root } = await session.send("DOM.getDocument");
  const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  await session.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["autofill"] });
  await expect(input).toHaveCSS("-webkit-text-fill-color", original.text);
  for (const focused of [false, true]) {
    if (focused) await input.focus();
    else await input.blur();
    const shadow = await input.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).toContain("inset");
    expect(shadow).toContain(original.surface);
    if (selector.includes("aria-label")) {
      await expect.poll(() => input.evaluate((el) =>
        el.nextElementSibling!.getBoundingClientRect().bottom <= el.getBoundingClientRect().top
      )).toBe(true);
      if (focused) expect(shadow).toContain("2px");
    }
  }
  await session.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
  await session.detach();
}

test.beforeEach(({ browserName }) => {
  test.skip(browserName !== "chromium", "Uses Chromium's forced autofill state.");
});

test("autofill matches login, registration and recovery panels", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/auth");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
    await checkAutofill(page, 'input[name="username"]');
    await checkAutofill(page, 'input[name="password"]');
    await page.getByText("Create a new account now.").click();
    await checkAutofill(page, 'input[name="email"]');
    await page.getByText("Login now.", { exact: true }).click();
    await page.getByText("Click here", { exact: true }).first().click();
    await checkAutofill(page, 'input[aria-label="Email"]');
  }
});

test("autofill preserves settings colors and floating labels", async ({ page }) => {
  const identifier = process.env.QUILLPOCKET_TEST_USER;
  const password = process.env.QUILLPOCKET_TEST_PASSWORD;
  test.skip(!identifier || !password, "Requires a test account.");
  const login = await page.request.post("/api/authenticate/login", { data: { identifier, password } });
  expect(login.ok()).toBe(true);
  await page.goto("/settings");
  await page.getByRole("tab", { name: "Personal" }).click();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
    await expect(page.locator('input[aria-label="Birthday"]')).toHaveCSS("background-color",
      colorScheme === "light" ? "rgb(245, 245, 247)" : "rgb(32, 33, 39)");
    await checkAutofill(page, 'input[aria-label="Birthday"]');
  }
});
