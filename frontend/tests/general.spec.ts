import { expect, test, type Locator, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});

async function register(page: Page) {
  const username = "qa" + randomUUID().slice(0, 8);
  const data = { username, password: randomUUID(), email: username + "@example.com" };
  expect((await page.request.post("/api/authenticate/register", { data })).ok()).toBe(true);
}

test.beforeEach(async ({ page }) => {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires an isolated database.");
  await register(page);
});

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const toggle = (page: Page, name: string) => page.getByRole("switch", { name });

for (const [mode, width] of [["desktop", 1440], ["mobile", 320], ["PWA", 390]] as const) {
  test.describe(mode, () => {
    const touch = mode !== "desktop";
    test.use({ viewport: { width, height: 820 }, hasTouch: touch, isMobile: touch });

    test("General preferences persist and control task, calendar and note views", async ({ page }) => {
      test.setTimeout(60000);
      page.setDefaultTimeout(6500);
      if (mode === "PWA") {
        await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
      }
      const press = (item: Locator) => touch ? item.tap() : item.click();
      const select = async (label: string, value: string) => {
        const target = button(page, label);
        await press(target);
        await press(page.getByRole("option", { name: value, exact: true }));
        await expect(target).toHaveText(value);
      };
      await page.goto("/settings");
      await expect(toggle(page, "Confirm before deleting")).toBeChecked();
      await expect(toggle(page, "Remember last opened page")).not.toBeChecked();
      await select("When QuillPocket opens", "Tags");
      await select("Default task filter", "Pending");
      await select("Default task sorting", "Oldest first");
      await select("Start of week", "Monday");
      await select("Time format", "24-hour");
      await select("Date format", "DD/MM/YYYY");
      for (const label of ["Confirm before deleting", "Remember last opened page"]) {
        await press(toggle(page, label).locator("xpath=ancestor::label"));
      }
      await page.reload();
      await expect(toggle(page, "Confirm before deleting")).not.toBeChecked();
      await expect(toggle(page, "Remember last opened page")).toBeChecked();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

      for (const [title, day] of [["Later", "24"], ["Earlier", "23"]]) {
        const date = "2035-10-" + day + "T15:00:00";
        expect((await page.request.post("/api/todos/addTodo", {
          data: { title, fromDate: date, toDate: date, tags: [] },
        })).ok()).toBe(true);
      }
      await page.goto("/my-task");
      await expect(page.getByRole("button", { name: /^Pending/ })).toHaveAttribute("aria-pressed", "true");
      await expect(button(page, "Sort tasks")).toHaveAttribute("title", "Oldest first");
      await expect(page.getByRole("checkbox").first()).toHaveAccessibleName("Mark Earlier as complete");
      await press(button(page, "Edit Earlier"));
      const from = page.getByRole("group", { name: "From Date & Time" });
      await expect(from.getByRole("spinbutton").first()).toHaveAccessibleName(/^day/i);
      await expect(from.getByRole("spinbutton", { name: /^hour/i })).toHaveText("15");
      await press(button(page, "Delete task"));
      await expect(button(page, "Edit Earlier")).toHaveCount(0);
      await expect(button(page, "Edit Later")).toBeVisible();

      const request = page.waitForRequest(req => req.url().endsWith("/api/calendar/getCalendarDetails"));
      await page.goto("/calendar");
      const { fromDate, toDate } = (await request).postDataJSON();
      const weekday = (text: string) => new Date(text.split("/").reverse().join("-")).getUTCDay();
      expect([weekday(fromDate), weekday(toDate)]).toEqual([1, 0]);
      await expect(page.locator(".rbc-header p").first()).toHaveText("Mon");
      await expect(page.locator(".rbc-header p").last()).toHaveText("Sun");
      await expect(page.locator(".rbc-time-gutter")).toContainText("13:00");

      expect((await page.request.put("/api/notes", { data: {
        noteId: randomUUID(), title: "Clock", body: "Test", pinned: false, tags: [],
      } })).ok()).toBe(true);
      await page.goto("/notes");
      const time = page.locator("time").first();
      await expect(time).toBeVisible();
      const expected = await time.evaluate(el => new Date((el as HTMLTimeElement).dateTime).toLocaleString("en-GB", {
        year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit", hourCycle: "h23",
      }));
      await expect(time).toHaveText(expected);
      await page.goto("/settings");
      await page.goto("/");
      await expect(page).toHaveURL("/notes");
      await page.goto("/settings");
      await press(toggle(page, "Remember last opened page").locator("xpath=ancestor::label"));
      await expect(toggle(page, "Remember last opened page")).not.toBeChecked();
      await page.goto("/");
      await expect(page).toHaveURL("/tags");
      await page.request.post("/api/logout");
      await register(page);
      await page.goto("/settings");
      await expect(button(page, "Default task filter")).toHaveText("All tasks");
      await expect(button(page, "Default task sorting")).toHaveText("Newest first");
      await expect(button(page, "Date format")).toHaveText("MM/DD/YYYY");
      await expect(button(page, "Time format")).toHaveText("12-hour");
      await expect(button(page, "Start of week")).toHaveText("Sunday");
      await expect(toggle(page, "Confirm before deleting")).toBeChecked();
    });
  });
}

test("turning off confirmations covers notes and tags but keeps account protection", async ({ page }) => {
  await page.goto("/settings");
  await page.waitForLoadState("networkidle");
  await toggle(page, "Confirm before deleting").press("Space");
  await expect(toggle(page, "Confirm before deleting")).not.toBeChecked();
  await page.getByRole("tab", { name: "Account" }).click();
  await button(page, "Delete Account").click();
  await expect(button(page, "Confirm Delete")).toBeVisible();
  await button(page, "Cancel").click();

  await page.goto("/tags");
  await page.getByPlaceholder("e.g. work, urgent, personal...").fill("sample");
  await button(page, "Add Tag").click();
  const remove = page.getByTitle("Delete tag #sample");
  await remove.click();
  await expect(remove).toHaveCount(0);

  expect((await page.request.put("/api/notes", { data: {
    noteId: randomUUID(), title: "Disposable", body: "Test", pinned: false, tags: [],
  } })).ok()).toBe(true);
  await page.goto("/notes");
  const click = (name: string) => button(page, name).click();
  await click("Open Disposable");
  await click("Delete note");
  await expect(page.getByText("No notes yet")).toBeVisible();
  await click("Trash");
  await click("Restore Disposable");
  await expect(page.getByText("Trash is empty")).toBeVisible();
  await click("Active");
  await click("Actions for Disposable");
  await click("Move to trash");
  await expect(page.getByText("No notes yet")).toBeVisible();
  await click("Trash");
  await click("Actions for Disposable");
  await click("Delete permanently");
  await expect(page.getByText("Trash is empty")).toBeVisible();
});

test("Sunday and 12-hour defaults, and birthday formatting preserve the stored day", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.locator(".rbc-header p").first()).toHaveText("Sun");
  await expect(page.locator(".rbc-time-gutter")).toContainText("1 PM");
  expect((await page.request.put("/api/user/updateUserDetails", { data: { birthday: "2000-02-25" } })).ok()).toBe(true);
  await page.goto("/settings");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await tab("Personal");
  await expect(page.getByLabel("Birthday")).toHaveValue("02/25/2000");
  await tab("General");
  await button(page, "Date format").click();
  await page.getByRole("option", { name: "DD/MM/YYYY" }).click();
  await tab("Personal");
  await expect(page.getByLabel("Birthday")).toHaveValue("25/02/2000");
  await page.getByLabel("Birthday").fill("28/03/2001");
  await button(page, "Save Changes").click();
  await expect(button(page, "Save Changes")).toBeHidden();
  await page.reload();
  await button(page, "Date format").click();
  await page.getByRole("option", { name: "MM/DD/YYYY" }).click();
  await tab("Personal");
  await expect(page.getByLabel("Birthday")).toHaveValue("03/28/2001");
});
