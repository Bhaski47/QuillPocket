---
name: quillpocket-ui-feedback
description: >-
  Use this skill when reviewing, adjusting, or responding to UI feedback on
  QuillPocket screens—especially My Tasks layout, search/toolbar proportions,
  extended page width, and Add/Edit task flows.
---

# QuillPocket UI Feedback

Respond to the owner's UI feedback as **design evidence**, not as a hard-coded
width, breakpoint, or prescribed layout. You have latitude to choose the visual
solution that best fits the screen in context.

## Recorded Design Evidence

- After a full-width redesign, the owner noted that the **My Tasks search bar**
  and the **extended page** looked awkward.
- Earlier, the owner asked to **remove the side task drawer** and keep
  **Add/Edit centered**.

## Workflow

1. **Review the affected screen in context.** Inspect the page as a whole—toolbar
   density, neighboring controls, content rhythm, and how it relates to the
   owner's prior feedback—before changing dimensions or layout.
2. **Proportion the search bar.** Size the search control relative to its
   toolbar and expected query length so it neither feels cramped nor stretches
   awkwardly across a wide viewport.
3. **Balance reading width and gutters.** Choose container width and horizontal
   gutters that keep extended pages visually cohesive and scannable instead of
   sparse or over-stretched.
4. **Retain centered editing by default.** Keep Add/Edit task flows centered
   (and avoid re-introducing a side task drawer) unless the user explicitly
   revises that preference.
5. **Verify renders and task workflows.**
   - Check both **narrow** and **wide** viewport renders for proportion,
     alignment, and overflow.
   - Exercise core task workflows (search/filter, add, edit, save/cancel) to
     confirm nothing regressed.
