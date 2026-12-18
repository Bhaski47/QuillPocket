import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

test("task filters, failed saves, profile privacy and offline logout", async ({ page, context }) => {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires an isolated production test instance.");
  const username = "qa" + randomUUID().slice(0, 8);
  const account = { username, password: randomUUID(), email: username + "@example.com" };
  const created = await page.request.post("/api/authenticate/register", { data: account });
  expect(created.status()).toBe(200);
  expect(await created.json()).not.toHaveProperty("other_message");
  const cookie = (await context.cookies()).find((item) => item.name === "token");
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  await page.goto("/my-task");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => document.cookie)).not.toContain("token=");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const task = (name: string) => page.getByRole("checkbox", { name, exact: true });
  const save = async () => {
    // HeroUI can change the button's accessible name while the spinner is
    // visible. Wait for the write before reloading or switching panels.
    const write = page.waitForResponse(response =>
      /\/api\/(user\/updateUserDetails|todos\/addTodo)$/.test(response.url()) &&
      ["PUT", "POST"].includes(response.request().method()));
    await button("Save Changes").click();
    expect((await write).ok()).toBeTruthy();
    await expect(button("Save Changes")).toBeHidden();
  };
  const add = async (title: string) => {
    await page.getByText("Add New Task", { exact: true }).click();
    await page.getByLabel("Title").first().fill(title);
    await save();
  };
  await add("First");
  await page.route("**/api/todos/updateTodo", (route) => route.fulfill({ status: 503 }), { times: 1 });
  await task("First").click();
  await expect(page.getByText("Update failed", { exact: true }).first()).toBeVisible();
  await expect(task("First")).not.toBeChecked();
  const label = page.locator("label").getByText("First", { exact: true });
  const strikeWidth = () => label.evaluate(el => parseFloat(getComputedStyle(el, "::before").width));
  await expect.poll(strikeWidth).toBe(0);
  await task("First").click();
  await expect(task("First")).toBeChecked();
  await expect(label).toHaveCSS("display", "flex");
  await expect.poll(strikeWidth).toBeGreaterThan(0);
  await page.getByRole("button", { name: /^Pending/ }).click();
  await add("Second");
  await expect(task("Second")).toBeAttached();
  await page.getByRole("button", { name: /^All Tasks/ }).click();
  await expect(task("First")).toBeChecked();
  await expect(task("Second")).not.toBeChecked();
  await page.getByPlaceholder("Search tasks by title or note...").fill("second");
  await button("Search").click();
  await expect(task("First")).toHaveCount(0);
  await button("Clear Search").click();
  await expect(task("First")).toBeChecked();
  await page.reload();
  await expect(task("First")).toBeChecked();
  await expect.poll(strikeWidth).toBeGreaterThan(0);

  await page.getByRole("button", { name: /^Pending/ }).click();
  await button("Edit Second").click();
  await button("Delete task").click();
  await button("Yes, Delete").click();
  await expect(task("Second")).toHaveCount(0);
  await page.getByRole("button", { name: /^All Tasks/ }).click();
  await expect(task("First")).toBeChecked();
  await expect(page.getByRole("button", { name: /^All Tasks/ })).toHaveText("All Tasks1");

  await page.goto("/tags");
  await page.getByPlaceholder("e.g. work, urgent, personal...").fill("sample");
  await button("Add Tag").click();
  await page.getByTitle("Delete tag #sample").click();
  await button("Delete Tag").click();
  await expect(page.getByTitle("Delete tag #sample")).toHaveCount(0);

  await page.goto("/settings");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true });
  await tab("Personal").click();
  const birthday = page.getByLabel("Birthday", { exact: true });
  const labelPosition = () => birthday.evaluate((input) => {
    const field = input.getBoundingClientRect();
    const label = input.nextElementSibling!.getBoundingClientRect();
    if (label.bottom <= field.top) return "above";
    if (label.top >= field.top && label.bottom <= field.bottom) return "inside";
    return "overlapping";
  });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
    await expect.poll(labelPosition).toBe("inside");
    await birthday.focus();
    await expect.poll(labelPosition).toBe("above");
    await birthday.fill("2000-01-01");
    await birthday.blur();
    await expect.poll(labelPosition).toBe("above");
    await birthday.clear();
    await birthday.blur();
    await expect.poll(labelPosition).toBe("inside");
  }
  await page.emulateMedia({ colorScheme: "light" });
  await page.getByLabel("Name", { exact: true }).fill("Test Person");
  await page.getByLabel("City").fill("Sample City");
  await save();
  await page.reload();
  await tab("Personal").click();
  await expect(page.getByLabel("City")).toHaveValue("Sample City");
  await page.getByLabel("City").clear();
  await save();
  await page.reload();
  await tab("Personal").click();
  await expect(page.getByLabel("City")).toHaveValue("");
  const profile = await context.newPage();
  await profile.goto("/user/" + username);
  await expect(profile.getByText(username, { exact: true }).first()).toBeVisible();
  await expect(profile.getByText("Test Person")).toHaveCount(0);
  await tab("Details").click();
  await page.getByLabel("Include my name and bio").check();
  await save();
  await profile.reload();
  await expect(profile.getByText("Test Person")).toBeVisible();
  await expect(profile.getByText(account.email)).toHaveCount(0);
  const counts = profile.getByRole("region", { name: "Task overview" }).locator("dd");
  await expect(counts).toHaveCount(3);
  for (const width of [320, 768, 1280]) {
    await profile.setViewportSize({ width, height: 800 });
    await expect(counts.last()).toBeInViewport();
    expect(await profile.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await profile.close();

  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  const paths = await page.evaluate(async () => {
    const requests = await Promise.all((await caches.keys()).map(async (key) => (await caches.open(key)).keys()));
    return requests.flat().map((request) => new URL(request.url).pathname);
  });
  expect(paths).toContain("/offline.html");
  expect(paths.some((path) => /^\/(my-task|settings|api|user|calendar|tags)(\/|$)/.test(path))).toBe(false);
  expect((await page.request.post("/api/logout")).ok()).toBe(true);
  await context.setOffline(true);
  await page.goto("/settings");
  await expect(page.getByText("Offline Mode")).toBeVisible();
  await expect(page.getByText("Test Person")).toHaveCount(0);
  await context.setOffline(false);
  await page.goto("/my-task");
  await expect(page).toHaveURL("/auth");
});
