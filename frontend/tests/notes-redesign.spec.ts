import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.use({
  baseURL: process.env.QUILLPOCKET_TEST_URL ?? "http://127.0.0.1:3000",
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
});
const account = () => {
  const username = "nq" + randomUUID().slice(0, 8);
  return { username, password: randomUUID(), email: username + "@example.com" };
};
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const body = (page: Page) => page.getByRole("textbox", { name: "Note body" });
async function seed(page: Page, title: string, text: string, html?: string) {
  const data = {
    noteId: randomUUID(),
    title,
    body: text,
    html,
    pinned: false,
    tags: ["Work", " work ", "#early    Summer"],
  };
  const response = await page.request.put("/api/notes", { data });
  expect(response.ok()).toBeTruthy();
  return (await response.json()).data;
}
test.beforeEach(async ({ page }) => {
  test.skip(
    process.env.QUILLPOCKET_DISPOSABLE_DB !== "1",
    "Isolated database only",
  );
  expect(
    (
      await page.request.post("/api/authenticate/register", { data: account() })
    ).ok(),
  ).toBeTruthy();
});

test("rich text, safe links, checklist, colour, keyboard saves and themes", async ({
  page,
}) => {
  const click = (name: string) => button(page, name).click();
  await page.goto("/notes");
  await click("New Note");
  await page.getByLabel("Note title").fill("Meeting");
  await body(page).click();
  await click("Bold");
  await page.keyboard.insertText("नमस्ते café 🌱");
  await body(page).press("ControlOrMeta+z");
  await expect(body(page)).toHaveText("");
  await body(page).press("ControlOrMeta+Shift+z");
  await expect(body(page)).toHaveText("नमस्ते café 🌱");
  await body(page).press("End");
  await body(page).press("Enter");
  await click("Checklist");
  await page.keyboard.insertText("Review");
  await page.getByRole("checkbox").check();
  await click("Link");
  await page.getByLabel("Link URL").fill("javascript:alert(1)");
  await expect(button(page, "Apply")).toBeDisabled();
  await page.getByLabel("Link URL").fill("https://example.org/");
  await click("Apply");
  await click("Change colour");
  await click("sage colour");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.keyboard.press("ControlOrMeta+s");
  await expect(
    page.getByRole("status").filter({ hasText: /^Saved$/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Open Meeting")).toBeVisible();
  await page.reload();
  await click("Open Meeting");
  await expect(body(page).locator("strong").first()).toHaveText("नमस्ते café 🌱");
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(body(page).getByRole("link")).toHaveAttribute(
    "href",
    "https://example.org/",
  );
  await expect(page.getByRole("dialog")).toHaveAttribute("data-color", "sage");
});

test("organize, duplicate, search, restore and permanently delete", async ({
  page,
}) => {
  const click = (name: string) => button(page, name).click();
  await seed(page, "Original", "One\nTwo");
  await page.goto("/notes");
  await click("List view");
  await click("Sort notes");
  await page.getByRole("menuitemradio", { name: "Alphabetical", exact: true }).click();
  await page.reload();
  await expect(button(page, "List view")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button(page, "Sort notes")).toHaveAttribute("title", "Alphabetical");
  await click("#early summer");
  await click("Actions for Original");
  await click("Duplicate");
  await expect(button(page, "Open Original (copy)")).toBeVisible();
  await click("Open Original");
  await expect(body(page).getByText("Two", { exact: true })).toBeVisible();
  await click("Close note");
  await expect(page.getByRole("dialog", { name: "Note editor" })).toHaveCount(0);
  const search = page.getByRole("searchbox");
  await search.fill("does not match either note");
  await expect(button(page, "Open Original")).toHaveCount(0);
  await search.fill("two");
  await expect(button(page, "Open Original")).toBeVisible();
  await search.clear();
  await click("Actions for Original");
  await click("Move to trash");
  await page.getByRole("dialog").getByRole("button", { name: "Move to trash" }).click();
  await expect(button(page, "Open Original")).toHaveCount(0);
  await click("Trash");
  await click("Restore Original");
  await expect(button(page, "Open Original")).toHaveCount(0);
  await click("Active");
  await click("Actions for Original");
  await click("Move to trash");
  await page.getByRole("dialog").getByRole("button", { name: "Move to trash" }).click();
  await expect(button(page, "Open Original")).toHaveCount(0);
  await click("Trash");
  await click("Actions for Original");
  await click("Delete permanently");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete permanently" })
    .click();
  await expect(page.getByText("Trash is empty")).toBeVisible();
  await click("Active");
  await expect(button(page, "Open Original (copy)")).toBeVisible();
});

test("concurrent tabs preserve both versions", async ({ page, context }) => {
  await seed(page, "Shared", "Draft");
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("/notes");
    await button(tab, "Open Shared").click();
    await expect(body(tab)).toHaveText("Draft");
  }
  await page.getByLabel("Note title").fill("First");
  await button(page, "Save").click();
  await expect(button(page, "Open First")).toBeVisible();
  await other.getByLabel("Note title").fill("Second");
  await button(other, "Save").click();
  await button(other, "Save a copy").click();
  await expect(button(other, "Open First")).toBeVisible();
  await expect(button(other, "Open Second")).toBeVisible();
});

test("stored markup, private access, account switch and literal legacy text", async ({
  page,
}) => {
  const note = await seed(
    page,
    "Private",
    "Visible",
    '<p>Visible<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">link</a></p>',
  );
  expect(note.html).not.toMatch(/script|onerror|img/i);
  const literal = "<b>literal</b>  中文\n\n    indented";
  await seed(page, "Plain", literal);
  await page.goto("/notes");
  await button(page, "Open Plain").click();
  await expect(body(page)).toHaveText("<b>literal</b>  中文    indented");
  expect(await body(page).innerText()).toContain("    indented");
  await page.keyboard.press("Escape");
  await button(page, "Open Private").click();
  await expect(body(page).locator("script,img,a[href]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.request.post("/api/logout");
  expect(
    (await page.request.post("/api/notes/read", { data: note })).status(),
  ).toBe(401);
  expect(
    (
      await page.request.post("/api/authenticate/register", { data: account() })
    ).ok(),
  ).toBeTruthy();
  for (const path of ["read", "move", "purge"])
    expect(
      (
        await page.request.post("/api/notes/" + path, {
          data: { ...note, target: "TRASH" },
        })
      ).status(),
    ).toBe(409);
  await page.reload();
  await expect(page.getByText("No notes yet")).toBeVisible();
  await expect(page.getByText("Private")).toHaveCount(0);
});

test("long notes, responsive surfaces, menus and safe back navigation", async ({
  page,
}) => {
  const title = "https://example.com/" + "very-long-".repeat(22);
  await seed(page, title, "語".repeat(40000) + "search target");
  await page.goto("/notes");
  await page.getByRole("searchbox").fill("search target");
  await expect(button(page, "Open " + title)).toBeVisible();
  for (const width of [320, 360, 390, 430, 768, 844, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 800 });
    await button(page, "Actions for " + title).click();
    await expect(button(page, "Move to trash")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await button(page, "Open " + title).click();
  await expect(body(page)).toContainText("search target");
  await page.getByLabel("Note title").fill("Keep this");
  await page.goBack();
  await button(page, "Keep editing").click();
  await expect(page.getByLabel("Note title")).toHaveValue("Keep this");
});

test("device preferences, keyboard tags and focus restoration", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByRole("tab", { name: "Notes" }).click();
  const selectPref = async (label: string, option: string) => {
    const trigger = button(page, label);
    await trigger.click();
    await page.getByRole("menuitemradio", { name: option, exact: true }).click();
    await expect(trigger).toContainText(option);
  };
  await selectPref("Default view", "List");
  await selectPref("Sort order", "Oldest first");
  await selectPref("Editor text size", "Large");
  await selectPref("Editor width", "Wide");
  await selectPref("Spacing", "Compact");
  await page.goto("/notes");
  await expect(button(page, "List view")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button(page, "Sort notes")).toHaveAttribute("title", "Oldest first");
  await button(page, "New Note").click();
  await expect(page.getByLabel("Note title")).toBeFocused();
  await page.getByLabel("Note title").fill("Keyboard");
  await expect(body(page)).toHaveCSS("font-size", "19px");
  await button(page, "Fullscreen").click();
  await button(page, "Exit fullscreen").click();
  const tag = page.getByLabel("Add note tag");
  await tag.fill("Travel");
  await tag.press("ControlOrMeta+s");
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(
    "Saved",
  );
  await button(page, "Done").click();
  await expect(button(page, "New Note")).toBeFocused();
  await expect(button(page, "#travel")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await button(page, "Open Keyboard").click();
  await button(page, "More formatting").click();
  await expect(button(page, "Redo")).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(button(page, "Open Keyboard")).toBeFocused();
});

test("HTML paste stays inert and a lost acknowledgement cannot create duplicates", async ({
  page,
}) => {
  await page.goto("/notes");
  await button(page, "New Note").click();
  await body(page).click();
  await body(page).evaluate((el) => {
    const data = new DataTransfer();
    data.setData(
      "text/html",
      '<p><b>Safe</b><img src=x onerror="window.bad=1"><script>alert(1)</script><a href="javascript:alert(1)"> text</a></p>',
    );
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(body(page)).toHaveText("Safe text");
  await expect(body(page).locator("script,img,a[href]")).toHaveCount(0);
  await page.route(
    "**/api/notes",
    async (route) => {
      const committed = await route.fetch();
      expect(committed.ok()).toBeTruthy();
      await route.abort("failed");
    },
    { times: 1 },
  );
  await button(page, "Save").click();
  await button(page, "Retry").click();
  await expect(button(page, "Open Safe text")).toBeVisible();
  const notes = (await (await page.request.get("/api/notes")).json()).data;
  expect(notes).toHaveLength(1);
  expect(notes[0].html).toContain("<strong>Safe</strong>");
});

test("a stale tab cannot write a new draft into a switched account", async ({
  page,
}) => {
  await page.goto("/notes");
  await button(page, "New Note").click();
  await page.getByLabel("Note title").fill("Never transfer");
  await page.request.post("/api/logout");
  expect(
    (
      await page.request.post("/api/authenticate/register", { data: account() })
    ).ok(),
  ).toBeTruthy();
  await button(page, "Save").click();
  await expect(
    page.getByRole("dialog", { name: "Notes locked" }),
  ).toBeVisible();
  expect((await (await page.request.get("/api/notes")).json()).data).toEqual(
    [],
  );
});

test("editing and reopening a task leaves a similarly named note private and unchanged", async ({
  page,
}) => {
  const note = await seed(page, "Grocery list", "Note only");
  await page.goto("/my-task");
  await page.getByText("Add New Task", { exact: true }).click();
  await page.getByLabel("Title").first().fill("Grocery list");
  await button(page, "Create Task").click();
  await button(page, "Edit Grocery list").click();
  const taskDialog = page.locator("dialog.task-sheet-dialog[open]");
  const title = taskDialog.getByLabel("Title", { exact: true });
  await expect(title).toHaveValue("Grocery list");
  // The browser can deliver the previous dialog's close event after reopening.
  await taskDialog.dispatchEvent("close");
  await expect(title).toBeVisible();
  await title.fill("Groceries");
  await button(page, "Save Changes").click();
  const task = page.getByRole("checkbox", { name: /^Mark Groceries as (incomplete|complete)$/ });
  let update = page.waitForResponse((r) =>
    r.url().endsWith("/api/todos/updateTodo"),
  );
  await task.click();
  expect((await update).ok()).toBeTruthy();
  await expect(task).toBeChecked();
  await page.reload();
  await expect(task).toBeChecked();
  update = page.waitForResponse((r) =>
    r.url().endsWith("/api/todos/updateTodo"),
  );
  await task.click();
  expect((await update).ok()).toBeTruthy();
  await expect(task).not.toBeChecked();
  await page.reload();
  await expect(task).not.toBeChecked();
  expect(
    (await (await page.request.post("/api/notes/read", { data: note })).json())
      .data,
  ).toEqual(note);
});

test("keyboard selection and toolbar formatting round trips", async ({
  page,
}) => {
  await page.goto("/notes");
  await button(page, "New Note").click();
  await body(page).click();
  await page.keyboard.insertText("Type sample");
  for (const label of [
    "Italic",
    "Underline",
    "Strikethrough",
    "Bullet list",
    "Numbered list",
    "Blockquote",
    "Inline code",
    "Code block",
    "Heading 1",
  ]) {
    await body(page).press("ControlOrMeta+a");
    await button(page, label).click();
    await expect(button(page, label)).toHaveAttribute("aria-pressed", "true");
    await button(page, label).click();
    await expect(button(page, label)).toHaveAttribute("aria-pressed", "false");
    await expect(body(page)).toHaveText("Type sample");
  }
  await button(page, "Undo").click();
  await expect(body(page).getByRole("heading", { level: 1 })).toHaveText(
    "Type sample",
  );
  await button(page, "Redo").click();
  await expect(body(page).getByRole("heading")).toHaveCount(0);
});

test.describe("mobile collection filters", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("Trash is on screen and tappable without sideways scrolling", async ({ page }) => {
    await seed(page, "Mobile note", "Check filters");
    await page.goto("/notes");
    await expect(button(page, "Open Mobile note")).toBeVisible();
    const group = page.getByRole("group", { name: "Note collections" });
    for (const width of [320, 360, 390, 430, 768]) {
      await page.setViewportSize({ width, height: 780 });
      for (const name of ["Trash", "Active"]) {
        const filter = group.getByRole("button", { name, exact: true });
        await expect(filter).toBeInViewport({ ratio: 1 });
        expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await filter.tap();
        await expect(filter).toHaveAttribute("aria-pressed", "true");
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
});

test("checked text survives saving and opening an existing note leaves the title alone", async ({ page }) => {
  await page.goto("/notes");
  await button(page, "New Note").click();
  await page.getByLabel("Note title").fill("Checklist preview");
  await body(page).click();
  await button(page, "Checklist").click();
  await page.keyboard.insertText("Finished");
  await expect(body(page)).toBeFocused();
  await expect(page.locator(".editor-frame [role=status] > span")).toHaveCSS("animation-name", "none");
  await page.getByRole("checkbox").check();
  await button(page, "Save").click();
  const card = button(page, "Open Checklist preview");
  await expect(card.locator("s")).toHaveText("Finished");
  await page.reload();
  await expect(card.locator("s")).toHaveCSS("text-decoration-line", "line-through");
  await card.click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(page.getByLabel("Note title")).not.toBeFocused();
  const item = body(page).locator("li p").first();
  await expect(item).toHaveCSS("text-decoration-line", "line-through");
  await page.getByRole("checkbox").uncheck();
  await expect(item).toHaveCSS("text-decoration-line", "none");
  await button(page, "Save").click();
  await page.reload();
  await expect(card).toContainText("Finished");
  await expect(card.locator("s")).toHaveCount(0);
});

test("mobile previews fit multiple lines alongside long labels", async ({ page }) => {
  const title = "Planning the next release with our team ".repeat(4);
  await seed(page, title, "https://example.org/" + "a".repeat(220));
  await page.goto("/notes");
  const card = page.locator(".note-open").first();
  await expect(card).toBeVisible();
  for (const width of [320, 375, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 810 });
    await expect.poll(() => card.locator("strong").evaluate(node => node.clientHeight)).toBe(48);
    expect(await card.locator(".excerpt").evaluate(node => node.clientHeight)).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("note tags can be renamed across views and toasts follow the theme", async ({ page }) => {
  await seed(page, "Catalog", "Text");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/tags");
  await button(page, "Rename tag #work").click();
  await page.getByLabel("Tag name", { exact: true }).fill("Deep   Work");
  await button(page, "Save name").click();
  const toast = page.locator(".app-toast").filter({ hasText: "Tag renamed" });
  await expect(toast).toBeVisible();
  const light = await toast.evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(toast).toHaveCSS("background-color", "rgb(43, 44, 50)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(toast).toHaveCSS("background-color", light);
  await page.goto("/my-task");
  await expect(button(page, "#deep work 0")).toBeVisible();
  await page.goto("/notes");
  await expect(button(page, "#deep work")).toBeVisible();
  await button(page, "Open Catalog").click();
  await expect(button(page, "Remove tag deep work")).toBeVisible();
});

test("manual strikethrough stays on the selected words after saving", async ({ page }) => {
  await page.goto("/notes");
  await button(page, "New Note").click();
  await page.getByLabel("Note title").fill("Formatting");
  await body(page).click();
  await page.keyboard.insertText("Keep ");
  await button(page, "Strikethrough").click();
  await page.keyboard.insertText("remove");
  await button(page, "Strikethrough").click();
  await page.keyboard.insertText(" keep");
  await button(page, "Save").click();
  const card = button(page, "Open Formatting");
  await expect(card.locator("s")).toHaveText("remove");
  await page.reload();
  await expect(card.locator("s")).toHaveText("remove");
  await card.click();
  await expect(body(page).locator("s")).toHaveText("remove");
});

test("editor preserves the workspace background and offers shared tag suggestions", async ({ page }) => {
  await seed(page, "Tagged", "Text");
  await page.goto("/notes");
  await button(page, "New Note").click();
  const editor = page.getByRole("dialog", { name: "Note editor" });
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await expect(page.locator("html")).toHaveClass(new RegExp(scheme));
    const background = await page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
    await expect(editor).toHaveCSS("background-color", background);
    await expect(editor.locator(".tools")).toHaveCSS("background-color", background);
    expect(await page.locator(".note-modal-backdrop").evaluate(el => getComputedStyle(el).backdropFilter)).toContain("blur");
  }
  const input = page.getByRole("combobox", { name: "Add note tag" });
  await input.fill("wo");
  await page.getByRole("option", { name: "#work" }).click();
  await expect(button(page, "Remove tag work")).toBeVisible();
  await expect(input).toHaveValue("");
  await page.setViewportSize({ width: 390, height: 844 });
  await input.fill("ear");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(button(page, "Remove tag early summer")).toBeVisible();
  await expect(button(page, "Remove tag ear")).toHaveCount(0);
  await input.fill("custom");
  await input.press("Enter");
  await expect(button(page, "Remove tag custom")).toBeVisible();
});

test("Notes filters exclude Archive UI and preserve previously archived notes in Active", async ({ page }) => {
  await seed(page, "Tagged", "Text");
  const archived = await seed(page, "Old archive", "Still accessible");
  expect((await page.request.post("/api/notes/move", {
    data: { noteId: archived.noteId, revision: archived.revision, target: "ARCHIVE" },
  })).ok()).toBe(true);
  await page.goto("/notes");
  await expect(button(page, "Archive")).toHaveCount(0);
  await expect(button(page, "Open Tagged")).toBeVisible();
  await expect(button(page, "Open Old archive")).toBeVisible();
  await expect(button(page, "#work")).toBeVisible();
});

test("tag list sorts by usage and stays readable on phones", async ({ page }) => {
  await seed(page, "Tagged", "Text");
  await page.goto("/tags");
  const name = page.getByLabel("Tag name", { exact: true });
  await name.fill("a".repeat(30));
  await button(page, "Add Tag").click();
  const labels = page.locator(".tag-label");
  await expect(labels.first()).toHaveText("#" + "a".repeat(30));
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await labels.first().evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await button(page, "Sort tags").click();
  await page.getByText("Most notes", { exact: true }).click();
  await expect(labels.last()).toHaveText("#" + "a".repeat(30));
  await page.getByRole("searchbox", { name: "Search tags" }).fill("#work");
  await expect(labels).toHaveCount(1);
  await expect(labels.first()).toHaveText("#work");
});

test("keeps the same editor mounted through its exit", async ({ page }) => {
  await page.goto("/notes");
  const create = button(page, "New Note");
  await create.click();
  const editor = page.getByRole("dialog", { name: "Note editor" });
  await expect(editor).toBeVisible();

  // Observe the closing phase even if it completes between Playwright polls.
  await page.evaluate(() => {
    const root = document.querySelector(".note-modal-root")!;
    const original = root.querySelector(".note-editor");
    const observer = new MutationObserver(() => {
      if (root.getAttribute("data-phase") !== "closing") return;
      document.documentElement.dataset.noteEditorRetained =
        String(root.querySelector(".note-editor") === original);
      observer.disconnect();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-phase"] });
  });
  await button(page, "Close note").click();
  await expect(page.locator("html")).toHaveAttribute("data-note-editor-retained", "true");
  await expect(editor).toHaveCount(0);
  await expect(create).toBeFocused();
  await create.click();
  await expect(editor).toBeVisible();
});
