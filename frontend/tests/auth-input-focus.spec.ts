import { expect, test } from "@playwright/test";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`login fields show one focus boundary in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/auth");
    await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));

    const username = page.locator('input[name="username"]');
    const password = page.locator('input[name="password"]');
    const wrapper = (field: typeof username) => field.locator("..");
    const bounds = await wrapper(username).boundingBox();
    const idleBorder = await wrapper(username).evaluate((node) => getComputedStyle(node).borderColor);

    await username.click();
    await expect(username).toBeFocused();
    await expect.poll(() => wrapper(username).evaluate((node) => getComputedStyle(node).borderColor))
      .not.toBe(idleBorder);
    await expect(username).toHaveCSS("outline-style", "none");
    expect(await wrapper(username).boundingBox()).toEqual(bounds);

    await username.press("Tab");
    await expect(password).toBeFocused();
    await expect(password).toHaveCSS("outline-style", "none");
    await expect.poll(() => wrapper(password).evaluate((node) => getComputedStyle(node).borderColor))
      .not.toBe(idleBorder);
    await password.press("Shift+Tab");
    await expect(username).toBeFocused();

    await username.press("Tab");
    await password.press("Tab");
    const toggle = wrapper(password).getByRole("button");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAccessibleName("Show password");
    await toggle.press("Enter");
    await expect(toggle).toHaveAccessibleName("Hide password");
    await expect(password).toHaveAttribute("type", "text");
    await expect(page.locator(".auth-panel form")).not.toContainText("Invalid Username");
    await toggle.press("Space");
    await expect(password).toHaveAttribute("type", "password");
    await toggle.press("Shift+Tab");
    await expect(password).toBeFocused();
    await password.press("Enter");
    await expect(page.locator(".auth-panel form")).toContainText("Invalid Username");
  });
}
