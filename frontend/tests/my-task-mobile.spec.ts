import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  hasTouch: true,
  screenshot: "only-on-failure",
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });

async function registerAndSeed(page: Page, count = 16) {
  const username = "mt" + randomUUID().slice(0, 8);
  const reg = await page.request.post("/api/authenticate/register", {
    data: { username, password: randomUUID(), email: `${username}@example.com` },
  });
  expect(reg.ok()).toBe(true);

  for (let i = 1; i <= count; i++) {
    const res = await page.request.post("/api/todos/addTodo", {
      data: {
        title: `Mobile task ${i}`,
        description: `Notes for task ${i}`,
        tags: i % 2 === 0 ? ["work", "urgent"] : ["personal"],
        fromDate: "2027-01-05T12:00:00",
        toDate: "2027-01-05T12:30:00",
      },
    });
    expect(res.ok()).toBe(true);
  }
}

test.beforeEach(() => {
  test.skip(
    process.env.QUILLPOCKET_DISPOSABLE_DB !== "1",
    "Requires an isolated test database.",
  );
});

for (const width of [320, 390] as const) {
  test(`mobile bottom sheet preserves scroll on row tap and Edit tap at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 760 });
    await registerAndSeed(page, 18);
    await page.goto("/my-task");
    await expect(page.getByRole("checkbox", { name: "Mark Mobile task 1 as complete", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    // Verify comfortable tap targets for Add New Task & status filters
    const addBtn = button(page, "Add New Task");
    const addBox = (await addBtn.boundingBox())!;
    expect(addBox.height).toBeGreaterThanOrEqual(44);

    // Scroll far down the list to the last task
    const targetRow = page.locator(".task-row").last();
    await targetRow.scrollIntoViewIfNeeded();
    const scrolledY = await page.evaluate(() => window.scrollY);
    expect(scrolledY).toBeGreaterThan(200);
    const targetEdit = targetRow.getByRole("button", { name: /^Edit / });
    const targetTitle = ((await targetEdit.getAttribute("aria-label")) ?? "").replace(/^Edit /, "");

    // 1. Open by tapping the task row
    const rowBox = (await targetRow.boundingBox())!;
    await page.touchscreen.tap(rowBox.x + rowBox.width * 0.72, rowBox.y + rowBox.height * 0.5);

    const dialog = page.locator("dialog.task-sheet-dialog[open]");
    await expect(dialog).toBeVisible();
    const panel = dialog.locator(".task-sheet-panel");
    await expect(panel).toBeVisible();

    // Sheet sits at bottom of viewport and scrollY did not jump
    await expect.poll(async () => {
      const box = (await panel.boundingBox())!;
      return Math.abs(box.y + box.height - 760);
    }).toBeLessThanOrEqual(2);
    expect((await panel.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolledY);

    await button(page, "Close").tap();
    await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolledY);

    // 2. Open by tapping the Edit button
    await targetEdit.tap();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolledY);
    await expect(panel.getByLabel("Title", { exact: true })).toHaveValue(targetTitle);

    await button(page, "Close task editor").tap();
    await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolledY);
  });
}

test("Add New Task, date/tag pickers, edit, and persistence work in mobile sheet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await registerAndSeed(page, 4);
  await page.goto("/my-task");

  await button(page, "Add New Task").tap();
  const dialog = page.locator("dialog.task-sheet-dialog[open]");
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Title", { exact: true }).fill("Created in sheet");
  await dialog.getByLabel("Description", { exact: true }).fill("Sheet body");

  // Date picker inside sheet
  const calBtn = dialog.getByRole("button", { name: /calendar/i }).first();
  await calBtn.scrollIntoViewIfNeeded();
  await calBtn.tap();
  const calPopover = page.locator(".task-calendar-popover");
  await expect(calPopover).toBeVisible();
  await calPopover.locator('[data-slot="next-button"]').click();
  await calPopover.locator('td [role="button"]:not([aria-disabled="true"])').first().click();
  await page.keyboard.press("Escape");
  await expect(calPopover).toHaveCount(0);

  // Tag picker inside sheet
  const tagInput = dialog.getByRole("combobox", { name: "Add a tag" });
  await tagInput.scrollIntoViewIfNeeded();
  await tagInput.fill("wo");
  const listbox = page.getByRole("listbox");
  await expect(listbox).toBeVisible();
  await listbox.getByRole("option", { name: "#work" }).click();
  await expect(dialog.getByText("#work", { exact: true })).toBeVisible();
  if (await listbox.isVisible()) await page.keyboard.press("Escape");

  const createWrite = page.waitForResponse(
    (res) => res.url().includes("/api/todos/addTodo") && res.status() === 200,
  );
  await button(page, "Create Task").tap();
  await createWrite;
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Created in sheet" })).toBeVisible();

  // Edit the newly created task by tapping its row
  const editBtn = button(page, "Edit Created in sheet");
  const row = editBtn.locator("xpath=ancestor::div[contains(@class,'task-row')]");
  const box = (await row.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * 0.72, box.y + box.height * 0.5);
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Title", { exact: true }).fill("Updated in sheet");
  const updateWrite = page.waitForResponse(
    (res) => res.url().includes("/api/todos/updateTodo") && res.status() === 200,
  );
  await button(page, "Save Changes").tap();
  await updateWrite;
  await expect(dialog).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Updated in sheet" })).toBeVisible();
});

test("dismissal, focus restoration, reduced motion, short screen, and simulated keyboard", async ({
  page,
}) => {
  await registerAndSeed(page, 6);

  // 1. Focus restoration & Escape dismissal with reduced motion
  await page.setViewportSize({ width: 390, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/my-task");

  const addBtn = button(page, "Add New Task");
  await addBtn.click();
  const dialog = page.locator("dialog.task-sheet-dialog[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".task-sheet-panel")).toHaveCSS("animation-name", "none");
  await expect(dialog.locator(".task-sheet-panel")).toHaveCSS("transform", "none");

  // Escape on open tag listbox should close only the listbox, not the sheet
  const tagInput = dialog.getByRole("combobox", { name: "Add a tag" });
  await tagInput.fill("pe");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(dialog).toBeVisible();

  // Second Escape closes the sheet and restores focus to Add New Task
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(addBtn).toBeFocused();

  // Edit button focus restoration on Close button
  const editBtn = button(page, "Edit Mobile task 1");
  await editBtn.click();
  await expect(dialog).toBeVisible();
  await button(page, "Close").click();
  await expect(dialog).toHaveCount(0);
  await expect(editBtn).toBeFocused();

  // 2. Short mobile viewport (320x480)
  await page.setViewportSize({ width: 320, height: 480 });
  await addBtn.tap();
  await expect(dialog).toBeVisible();
  const closeBtn = button(page, "Close");
  const saveBtn = button(page, "Create Task");
  await expect(closeBtn).toBeVisible();
  await expect(saveBtn).toBeVisible();
  const closeBox = (await closeBtn.boundingBox())!;
  const saveBox = (await saveBtn.boundingBox())!;
  expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(480);
  expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(480);

  // 3. Simulated mobile keyboard via visualViewport resize
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, {
      height: { configurable: true, value: 380 },
      offsetTop: { configurable: true, value: 24 },
    });
    viewport.dispatchEvent(new Event("resize"));
    viewport.dispatchEvent(new Event("scroll"));
  });
  await expect.poll(async () => {
    const b = await saveBtn.boundingBox();
    return b ? Math.round(b.y + b.height) : -1;
  }).toBeLessThanOrEqual(404);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await closeBtn.tap();
  await expect(dialog).toHaveCount(0);
});

test("wide desktop keeps task editing centered without moving the task list", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await registerAndSeed(page, 8);
  await page.goto("/my-task");

  const listPanel = page.locator("[data-my-tasks-grid] > .ui-panel");
  await expect(listPanel).toBeVisible();
  const listBefore = (await listPanel.boundingBox())!;

  await button(page, "Edit Mobile task 1").click();
  const editor = page.getByRole("region", { name: "Task editor" });
  await expect(editor).toBeVisible();
  const dialog = page.locator("dialog.task-sheet-dialog[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("region", { name: "Task editor" })).toBeVisible();

  const listAfter = (await listPanel.boundingBox())!;
  expect(Math.abs(listAfter.x - listBefore.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(listAfter.width - listBefore.width)).toBeLessThanOrEqual(1);

  const panel = dialog.locator(".task-sheet-panel");
  await expect.poll(async () => {
    const box = (await panel.boundingBox())!;
    return Math.abs(box.x + box.width / 2 - 960) + Math.abs(box.y + box.height / 2 - 540);
  }).toBeLessThanOrEqual(2);
  await button(page, "Close task editor").click();
  await expect(dialog).toHaveCount(0);
  await expect(button(page, "Edit Mobile task 1")).toBeFocused();
});

for (const width of [390, 1440]) {
  test(`task panel runs a complete 350ms transition at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await registerAndSeed(page, 1);
    await page.goto("/my-task");
    const trigger = button(page, "Add New Task");
    await trigger.click();
    const dialog = page.locator("dialog.task-sheet-dialog[open]");
    const panel = dialog.locator(".task-sheet-panel");
    await expect(dialog).toHaveAttribute("data-phase", "open");
    await expect(panel).toHaveCSS("transition-duration", width < 640 ? "0.35s" : "0.35s, 0.35s");
    await panel.evaluate(async (element) => {
      await Promise.allSettled(element.getAnimations().map(({ finished }) => finished));
    });

    await expect(dialog).toHaveAttribute("data-motion-settled", "");
    // Sample the exit beyond the old 320ms point on the animation timeline.
    await page.evaluate(() => {
      const panel = document.querySelector(".task-sheet-panel")!;
      panel.addEventListener("transitionrun", () => {
        for (const animation of panel.getAnimations()) {
          animation.pause();
          animation.currentTime = 330;
        }
        panel.setAttribute("data-exit-sampled", "");
      }, { once: true });
    });
    await page.keyboard.press("Escape");
    await expect(panel).toHaveAttribute("data-exit-sampled", "");
    await expect(dialog).not.toHaveAttribute("data-motion-settled");
    const durations = await panel.evaluate((element) =>
      element.getAnimations().map((animation) => animation.effect?.getComputedTiming().duration),
    );
    expect(durations).toContain(350);
    await panel.evaluate((element) => {
      for (const animation of element.getAnimations()) animation.play();
    });
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test("idle task controls stay hidden and start each edit with a clean draft", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await registerAndSeed(page, 2);
  await page.goto("/my-task");
  const closed = page.locator("dialog.task-sheet-dialog:not([open]) input[placeholder='Name your task']");
  const editor = page.getByRole("region", { name: "Task editor" });
  await expect(closed).toBeAttached();
  await expect(editor).toHaveCount(0);
  await expect(closed).not.toBeFocused();
  await button(page, "Edit Mobile task 1").tap();
  const title = editor.getByLabel("Title", { exact: true });
  await expect(title).toHaveValue("Mobile task 1");
  await button(page, "Close task editor").tap();
  await expect(closed).toBeAttached();
  await button(page, "Add New Task").tap();
  await expect(title).toHaveValue("");
  await expect(title).toBeFocused();
  await title.fill("Transient draft");
  await page.keyboard.press("Escape");
  await button(page, "Discard").tap();
  await expect(closed).toBeAttached();
  await button(page, "Edit Mobile task 2").tap();
  await expect(title).toHaveValue("Mobile task 2");
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
});

test("mobile menu slides for 350ms each way and respects reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await registerAndSeed(page, 0);
  await page.goto("/my-task");
  const sidebar = page.locator("#app-sidebar");
  const open = button(page, "Open sidebar");
  const close = button(page, "Close sidebar");
  await sidebar.evaluate((node) => {
    node.addEventListener("transitionend", (event) => {
      const transition = event as TransitionEvent;
      if (transition.target === node && transition.propertyName === "transform") {
        node.setAttribute("data-last-slide", node.getAttribute("data-open") + "-" + transition.elapsedTime);
      }
    });
  });
  await open.tap();
  await expect(sidebar).toHaveAttribute("data-last-slide", "true-0.35");
  await expect(close).toBeFocused();
  await close.tap();
  await expect(sidebar).toHaveAttribute("data-last-slide", "false-0.35");
  await expect(sidebar).toBeHidden();
  await expect(open).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open.tap();
  await expect(sidebar).toHaveCSS("transition-property", "opacity, visibility");
  await page.keyboard.press("Escape");
  await expect(sidebar).toBeHidden();
});
