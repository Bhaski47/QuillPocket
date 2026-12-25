import { expect, test, type Locator, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  hasTouch: true,
  screenshot: "only-on-failure",
});

const widths = [320, 375, 390, 393, 430, 768, 1024, 1280, 1440, 1920];
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });

async function contained(locator: Locator) {
  await expect(locator).toBeVisible();
  await expect.poll(() => locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      width: rect.width > 0,
      height: rect.height > 0,
      left: Math.max(0, Math.round(-rect.left)),
      top: Math.max(0, Math.round(-rect.top)),
      right: Math.max(0, Math.round(rect.right - document.documentElement.clientWidth)),
      bottom: Math.max(0, Math.round(rect.bottom - innerHeight)),
    };
  }), { message: String(locator) }).toEqual({ width: true, height: true, left: 0, top: 0, right: 0, bottom: 0 });
}

async function seedNote(page: Page, index: number) {
  const noteId = randomUUID();
  const response = await page.request.put("/api/notes", {
    data: {
      noteId,
      title: "Project note " + index,
      body: "Review the latest draft.\nBring updates to the next meeting.",
      pinned: false,
      tags: ["planning", "review", "design"],
    },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()).data;
}

test.beforeEach(async ({ page }) => {
  test.skip(process.env.QUILLPOCKET_DISPOSABLE_DB !== "1", "Requires an isolated test database.");
  const username = "ui" + randomUUID().slice(0, 8);
  const response = await page.request.post("/api/authenticate/register", {
    data: { username, password: randomUUID(), email: username + "@example.com" },
  });
  expect(response.ok()).toBe(true);
});

test("responsive shell, theme states and Notes action placement", async ({ page }, info) => {
  test.setTimeout(120_000);
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") runtimeErrors.push(message.text());
  });
  for (let index = 1; index <= 12; index++) await seedNote(page, index);
  const discarded = await seedNote(page, 0);
  expect((await page.request.post("/api/notes/move", {
    data: { noteId: discarded.noteId, revision: discarded.revision, target: "TRASH" },
  })).ok()).toBe(true);
  expect((await page.request.post("/api/todos/addTodo", {
    data: { title: "Plan the review", description: "", tags: ["planning", "review"], fromDate: "2027-01-05T12:00:00", toDate: "2027-01-05T12:00:00" },
  })).ok()).toBe(true);

  for (const colorScheme of ["light", "dark"] as const) {
    const color = colorScheme === "light" ? "rgb(109, 40, 217)" : "rgb(196, 181, 253)";
    await page.emulateMedia({ colorScheme });
    for (const width of widths) {
      await page.setViewportSize({ width, height: 760 });
      await page.goto("/notes");
      await expect(button(page, "All tags")).toHaveCSS("color", color);
      await expect(button(page, "Active")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("main h1")).toHaveCount(1);
      const brand = page.locator(width < 640 ? ".app-topbar .app-brand" : ".app-sidebar .app-brand");
      await contained(brand);
      await expect(brand.locator("svg")).toBeVisible();
      expect(await brand.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.screenshot({ path: info.outputPath(`notes-${colorScheme}-${width}.png`), animations: "disabled" });

      if (width < 640) {
        const trigger = button(page, "Open sidebar");
        for (const y of [0, 550]) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
          await contained(trigger);
          const hitArea = (await trigger.boundingBox())!;
          // Hit the pinned header as a user would, without scrollIntoView.
          await page.touchscreen.tap(hitArea.x + hitArea.width / 2, hitArea.y + hitArea.height / 2);
          await expect(button(page, "Close sidebar")).toBeFocused();
          await contained(page.getByRole("navigation", { name: "Main navigation" }));
          if (y === 0) await button(page, "Close sidebar").tap();
          else await page.keyboard.press("Escape");
          await expect(trigger).toBeFocused();
          expect(await page.evaluate(() => window.scrollY)).toBe(y);
        }
      }
      if ([320, 768, 1920].includes(width)) {
        const action = page.getByRole("button", { name: /Actions for Project note/ }).last();
        await action.scrollIntoViewIfNeeded();
        await action.press("Enter");
        const popup = page.locator(".note-menu");
        await contained(popup);
        await expect(button(page, "Move to trash")).toBeVisible();
        expect(await popup.locator('[data-color="sage"]').evaluate((swatch) => getComputedStyle(swatch).backgroundColor))
          .not.toBe(await popup.locator('[data-color="default"]').evaluate((swatch) => getComputedStyle(swatch).backgroundColor));
        await page.keyboard.press("Tab");
        expect(await popup.evaluate((node) => node.contains(document.activeElement))).toBe(true);
        await page.keyboard.press("Escape");
        await expect(popup).toHaveCount(0);
        await expect(action).toBeFocused();
        await action.tap();
        await contained(popup);
        await page.mouse.click(1, 1);
        await expect(popup).toHaveCount(0);
      }

      await page.goto("/my-task");
      await expect(button(page, /^All Tasks/)).toHaveCSS("color", color);
      await expect(button(page, "All tags")).toHaveAttribute("aria-pressed", "true");
      await expect(button(page, "All tags")).not.toHaveCSS("color", color);
      await expect(page.getByRole("checkbox", { name: "Plan the review" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.screenshot({ path: info.outputPath(`tasks-${colorScheme}-${width}.png`), animations: "disabled" });
    }
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/notes");
  await button(page, "Trash").tap();
  await expect(button(page, "Trash")).toHaveCSS("color", "rgb(196, 181, 253)");
  await button(page, "Actions for Project note 0").tap();
  await contained(page.locator(".note-menu"));
  await expect(button(page, "Delete permanently")).toBeVisible();
  expect(runtimeErrors).toEqual([]);
});

test("exposed Task pickers and Notes palette stay within narrow and desktop viewports", async ({ page }, info) => {
  test.setTimeout(60_000);
  const response = await page.request.post("/api/todos/addTodo", {
    data: { title: "Tag source", tags: ["research", "review", "alpha", "beta", "gamma", "delta", "epsilon"], fromDate: "2027-01-05T12:00:00", toDate: "2027-01-05T12:00:00" },
  });
  expect(response.ok()).toBe(true);

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 620 });
    await page.goto("/my-task");
    await expect(page.getByRole("checkbox", { name: "Tag source" })).toBeVisible();
    await button(page, "Sort tasks").tap();
    await page.getByRole("menuitemradio", { name: "Oldest first", exact: true }).tap();
    await expect(button(page, "Sort tasks")).toHaveAttribute("title", "Oldest first");
    await button(page, "More tags").tap();
    await page.getByRole("menuitemradio", { name: "#research", exact: true }).tap();
    await expect(button(page, "More tags")).toContainText("#research");
    await button(page, "Add New Task").tap();
    const taskEditor = page.getByRole("dialog", { name: "Add new task" });
    const tag = taskEditor.getByRole("combobox", { name: "Add a tag" });
    await tag.scrollIntoViewIfNeeded();
    await tag.focus();
    await tag.fill("re");
    const list = page.getByRole("listbox");
    await contained(list);
    await tag.press("ArrowDown");
    await tag.press("Escape");
    await expect(list).toBeHidden();
    const calendars = taskEditor.getByRole("button", { name: /calendar/i });
    await expect(calendars).toHaveCount(2);
    for (const trigger of await calendars.all()) {
      await trigger.tap();
      const calendar = page.locator(".task-calendar-popover");
      await contained(calendar);
      expect(await calendar.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({ path: info.outputPath(`task-calendar-${width}-${await trigger.getAttribute("id")}.png`), animations: "disabled" });
      await page.keyboard.press("Escape");
      await expect(calendar).toHaveCount(0);
    }

    await page.goto("/notes");
    await button(page, "New Note").tap();
    const dialog = page.getByRole("dialog");
    const colour = button(page, "Change colour");
    await colour.tap();
    const palette = page.locator(".note-menu");
    await contained(palette);
    await button(page, "sage colour").tap();
    await expect(dialog).toHaveAttribute("data-color", "sage");
    await colour.tap();
    await page.keyboard.press("Escape");
    await expect(palette).toHaveCount(0);
    await expect(dialog).toBeVisible();
  }
});

test("slow Notes loads respect grid, list, reduced motion and background refresh", async ({ page }, info) => {
  const note = await seedNote(page, 1);
  const devtools = await page.context().newCDPSession(page);
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, "standalone", { value: true });
  });
  const searchURL = "**/api/notes/search";
  for (const view of ["grid", "list"]) {
    await page.setViewportSize({ width: view === "grid" ? 390 : 1280, height: 760 });
    await page.emulateMedia({ colorScheme: view === "grid" ? "light" : "dark", reducedMotion: view === "grid" ? "no-preference" : "reduce" });
    if (view === "grid") {
      await devtools.send("Emulation.setSafeAreaInsetsOverride", {
        insets: { top: 24, bottom: 17, left: 12, right: 12 },
      });
    } else {
      await devtools.send("Emulation.setSafeAreaInsetsOverride", { insets: {} });
      await page.evaluate(() => {
        localStorage.setItem("notequick.notes.preferences", JSON.stringify({ view: "list" }));
      });
    }
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.route(searchURL, async (route) => {
      await gate;
      await route.continue();
    }, { times: 1 });
    await page.goto("/notes");
    if (view === "grid") {
      await expect(page.locator(".app-topbar")).toHaveCSS("padding-top", "34px");
      await button(page, "Open sidebar").tap();
      await expect(page.locator(".app-sidebar")).toHaveCSS("padding-bottom", "17px");
      await button(page, "Close sidebar").tap();
      await expect(page.locator(".app-sidebar")).toBeHidden();
    }
    const skeleton = page.locator(`section[aria-busy=true] .note-cards.${view}`);
    await expect(skeleton).toBeVisible();
    await expect(skeleton.locator(".skeleton-block").first()).toHaveCSS("animation-name", view === "grid" ? "skeleton-pulse" : "none");
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
    await page.screenshot({ path: info.outputPath(`loading-${view}.png`), animations: "allow" });
    const placeholderTop = (await skeleton.locator("article").first().boundingBox())!.y;
    release();
    await expect(button(page, "Open " + note.title)).toBeVisible();
    const cardTop = (await page.locator(".note-cards article").first().boundingBox())!.y;
    expect(Math.abs(placeholderTop - cardTop)).toBeLessThanOrEqual(1);
    await expect(button(page, view === "grid" ? "Grid view" : "List view")).toHaveAttribute("aria-pressed", "true");
    await expect(skeleton).toHaveCount(0);
    let finish!: () => void;
    const refresh = new Promise<void>((resolve) => { finish = resolve; });
    await page.route(searchURL, async (route) => {
      await refresh;
      await route.continue();
    }, { times: 1 });
    await button(page, "Pin " + note.title).tap();
    await expect(page.locator("div[aria-busy=true]")).toBeVisible();
    await expect(button(page, "Open " + note.title)).toBeVisible();
    await expect(skeleton).toHaveCount(0);
    finish();
    await expect(button(page, "Unpin " + note.title)).toBeVisible();
    await button(page, "Unpin " + note.title).tap();
    await expect(button(page, "Pin " + note.title)).toBeVisible();
  }
});

test("mobile editor stays inside the visual viewport across focus changes", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, bottom: 24 } });
  await page.goto("/notes");
  await button(page, "New Note").tap();
  const header = page.locator(".editor-frame > header");
  const footer = page.locator(".editor-frame > footer");
  await expect(header).toBeVisible();
  const resize = (height: number, offsetTop: number) => page.evaluate(({ height, offsetTop }) => {
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, {
      height: { configurable: true, value: height },
      offsetTop: { configurable: true, value: offsetTop },
    });
    viewport.dispatchEvent(new Event("resize"));
    viewport.dispatchEvent(new Event("scroll"));
  }, { height, offsetTop });
  await resize(408, 32);
  for (const name of ["Note title", "Add note tag", "Note body", "Note title"]) {
    const field = page.getByLabel(name, { exact: true });
    await field.focus();
    await expect(field).toBeFocused();
    expect(await field.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    await expect.poll(async () => (await header.boundingBox())!.y).toBe(89);
    await expect.poll(() => footer.evaluate(el => el.getBoundingClientRect().bottom)).toBe(440);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
  await resize(852, 0);
  await expect.poll(async () => (await header.boundingBox())!.y).toBe(57);
  await button(page, "Close note").tap();
  await expect(header).toBeHidden();
});

test("rapid switches leave each indicator aligned with the selected segment", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion, colorScheme: "dark" });
    for (const path of ["/notes", "/my-task"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      for (const group of await page.locator(".segments").all()) {
        const buttons = group.getByRole("button");
        for (const index of [1, 0, (await buttons.count()) - 1]) await buttons.nth(index).tap();
        await expect(buttons.last()).toHaveAttribute("aria-pressed", "true");
        const indicator = group.locator(".segment-indicator");
        // Resolve the segment's theme token in the same CSS context as the indicator.
        const selectedTint = await group.evaluate((el) => {
          const probe = document.createElement("span");
          probe.style.cssText = "position:absolute; visibility:hidden; background-color:var(--segment-fill)";
          el.append(probe);
          const color = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return color;
        });
        expect(selectedTint).not.toBe("rgba(0, 0, 0, 0)");
        await expect(indicator).toHaveCSS("background-color", selectedTint);
        await expect.poll(async () => {
          const selected = (await buttons.last().boundingBox())!;
          const fill = (await indicator.boundingBox())!;
          return Math.abs(selected.x - fill.x) + Math.abs(selected.width - fill.width);
        }).toBeLessThan(1);
      }
    }
  }
});
