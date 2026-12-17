export const startupPages = [
  { path: "/my-task", label: "My Tasks" },
  { path: "/notes", label: "Notes" },
  { path: "/calendar", label: "Calendar" },
  { path: "/tags", label: "Tags" },
];

export function startupPath(value?: string) {
  return startupPages.find(({ path }) => path === value)?.path ?? "/my-task";
}

export function startupCookie(userId: string) {
  return "nq-start-" + userId;
}
