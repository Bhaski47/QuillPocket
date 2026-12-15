import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.NOTEQUICK_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

test("private notes, autosave, pinning, retries and deletion", async ({ page, browser }) => {
  test.skip(process.env.NOTEQUICK_DISPOSABLE_DB !== "1", "Requires a disposable database.");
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
  await expect(page).toHaveTitle("Notes | NoteQuick");
  await button("New Note").click();
  const title = page.getByLabel("Note title");
  const body = page.getByLabel("Note body");
  await title.fill("Ideas");
  await body.fill("A private thought");
  await button("Pin note").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  const pinned = page.getByRole("region", { name: "Pinned" });
  await expect(pinned.getByText("Ideas")).toBeVisible();
  await button("New Note").click();
  await body.fill("Shopping list");
  await button("Done").click();
  await expect(button("Open Shopping list")).toBeVisible();
  await page.getByRole("searchbox").fill("private");
  await expect(button("Open Shopping list")).toHaveCount(0);
  await page.getByRole("searchbox").clear();
  await button("Open Ideas").click();
  await expect(body).toHaveValue("A private thought");
  await page.route("**/api/notes", (route) => route.fulfill({ status: 503 }), { times: 1 });
  await body.fill("Keep this edit");
  await expect(button("Retry")).toBeVisible();
  await expect(body).toHaveValue("Keep this edit");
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
  await body.fill("In flight");
  await sent;
  await body.fill("Last edit");
  await button("Done").click();
  release();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Last edit")).toBeVisible();

  // A newer revision from another tab must survive a stale save.
  await button("Open Ideas").click();
  const latest = (await (await page.request.get("/api/notes")).json()).data;
  const current = latest.find((note: { title: string }) => note.title === "Ideas");
  expect((await page.request.put("/api/notes", { data: { ...current, body: "Newer revision" } })).ok()).toBeTruthy();
  await body.fill("Unsaved draft");
  await expect(button("Save a copy")).toBeVisible();
  await expect(body).toHaveValue("Unsaved draft");
  await button("Discard changes").click();
  await expect(page.getByText("Newer revision")).toBeVisible();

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
