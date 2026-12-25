import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

test("private notes, autosave, pinning, retries and deletion", async ({ page, browser }) => {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires a disposable database.");
  const account = () => {
    const username = "note" + randomUUID().slice(0, 8);
    return { username, password: randomUUID(), email: username + "@example.com" };
  };
  await page.goto("/notes");
  await expect(page).toHaveURL("/auth");
  expect((await page.request.get("/api/notes")).status()).toBe(401);
  expect((await page.request.post("/api/authenticate/register", { data: account() })).ok()).toBeTruthy();
  await page.goto("/my-task");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Notes").click();
  await expect(page).toHaveTitle("Notes | QuillPocket");
  await button("New Note").click();
  const title = page.getByLabel("Note title");
  const body = page.getByLabel("Note body");
  const replaceBody = async (text: string) => {
    await body.click();
    await body.press("ControlOrMeta+a");
    await page.keyboard.insertText(text);
    await expect(body).toHaveText(text);
  };
  const tag = page.getByLabel("Add note tag");
  await title.fill("Ideas");
  await tag.fill("Work");
  await tag.press("Enter");
  await expect(button("Remove tag work")).toBeVisible();
  await expect(page.getByText("Unsaved", { exact: true })).toBeVisible();
  // Wait past the debounce interval to ensure the default mode never writes.
  await page.waitForTimeout(800);
  expect((await (await page.request.get("/api/notes")).json()).data).toEqual([]);
  await page.keyboard.press("Escape");
  await button("Keep editing").click();
  await button("Save").click();
  await expect(button("Open Ideas")).toBeVisible();
  await button("Open Ideas").click();
  await replaceBody("Discard this edit");
  await button("Close note").click();
  await button("Discard").click();
  await page.goto("/settings");
  const settings = page.getByRole("tab", { name: "Notes", exact: true });
  await settings.click();
  const autosave = page.getByLabel("Autosave notes");
  await expect(autosave).not.toBeChecked();
  await autosave.press("Space");
  await expect(autosave).toBeChecked();
  await page.reload();
  await settings.click();
  await expect(autosave).toBeChecked();
  await button("Notes").click();
  await button("Open Ideas").click();
  await expect(body).toHaveText("");
  await expect(button("Remove tag work")).toBeVisible();
  await replaceBody("A private thought");
  await button("Pin note").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  const pinned = page.getByRole("region", { name: "Pinned" });
  await expect(pinned.getByText("Ideas")).toBeVisible();
  await button("New Note").click();
  await replaceBody("Shopping list");
  await button("Done").click();
  await expect(button("Open Shopping list")).toBeVisible();
  await button("#work").click();
  await expect(button("Open Shopping list")).toHaveCount(0);
  await expect(button("Open Ideas")).toBeVisible();
  await button("All tags").click();
  await page.getByRole("searchbox").fill("private");
  await expect(button("Open Shopping list")).toHaveCount(0);
  await page.getByRole("searchbox").clear();
  await button("Open Ideas").click();
  await expect(body).toHaveText("A private thought");
  await page.route("**/api/notes", (route) => route.fulfill({ status: 503 }), { times: 1 });
  await replaceBody("Keep this edit");
  await expect(button("Retry")).toBeVisible();
  await expect(body).toHaveText("Keep this edit");
  await button("Retry").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await button("Done").click();
  await button("Unpin Ideas").click();
  await expect(pinned).toHaveCount(0);
  await page.reload();
  await expect(button("Pin Ideas")).toBeVisible();
  await expect(page.getByText("Keep this edit")).toBeVisible();

  const notes = (await (await page.request.get("/api/notes")).json()).data;
  expect(notes).toHaveLength(2);
  const other = await browser.newContext({ baseURL: new URL(page.url()).origin });
  expect((await other.request.post("/api/authenticate/register", { data: account() })).ok()).toBeTruthy();
  expect((await (await other.request.get("/api/notes")).json()).data).toEqual([]);
  expect((await other.request.put("/api/notes", { data: notes[0] })).status()).toBe(409);
  expect((await other.request.post("/api/notes/delete", { data: notes[0] })).status()).toBe(409);
  await other.close();

  // Keep typing while the first save is in flight, then close immediately.
  await button("Open Ideas").click();
  const sent = page.waitForRequest((req) => req.method() === "PUT" && req.url().endsWith("/api/notes"));
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/notes", async (route) => {
    await gate;
    await route.continue();
  }, { times: 1 });
  await replaceBody("In flight");
  await sent;
  await replaceBody("Last edit");
  await button("Done").click();
  release();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Last edit")).toBeVisible();

  // A newer revision from another tab must survive a stale save.
  await button("Open Ideas").click();
  // The editor now fetches the document separately from the card preview.
  await expect(body).toHaveText("Last edit");
  const latest = (await (await page.request.get("/api/notes")).json()).data;
  const current = latest.find((note: { title: string }) => note.title === "Ideas");
  expect((await page.request.put("/api/notes", { data: { ...current, body: "Newer revision" } })).ok()).toBeTruthy();
  await replaceBody("Unsaved draft");
  await expect(button("Save a copy")).toBeVisible();
  await expect(body).toHaveText("Unsaved draft");
  await button("Discard changes").click();
  await expect(page.getByText("Newer revision")).toBeVisible();

  await page.goto("/settings");
  await settings.click();
  await autosave.press("Space");
  await expect(autosave).not.toBeChecked();
  await button("Notes").click();
  await button("Open Ideas").click();
  await button("Remove tag work").click();
  const [tagSave] = await Promise.all([
    page.waitForResponse((response) =>
      response.request().method() === "PUT" && response.url().endsWith("/api/notes"),
    ),
    button("Save").click(),
  ]);
  expect(tagSave.ok()).toBeTruthy();
  expect(tagSave.request().postDataJSON().tags).not.toContain("work");
  await expect(page.getByRole("dialog", { name: "Note editor" })).toHaveCount(0);
  await expect(button("Open Ideas")).not.toContainText("#work");
  await page.reload();
  await expect(button("Open Ideas")).toBeVisible();
  // Detaching a tag only changes the note. It stays in the shared catalog.
  await expect(button("Open Ideas")).not.toContainText("#work");
  await expect(button("#work")).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 700 });
  await button("Open Ideas").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await button("Delete note").click();
  await button("Delete").click();
  await expect(button("Open Shopping list")).toBeVisible();
  await expect(button("Open Ideas")).toHaveCount(0);
  await page.goto("/my-task");
  await expect(page.getByText("No tasks yet")).toBeVisible();
});
