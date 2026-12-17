import type { SortOrder, StatusFilter } from "@/store/useTodoStore";

export type GeneralPreferences = {
  taskFilter: StatusFilter;
  taskSort: SortOrder;
  weekStart: "sun" | "mon";
  timeFormat: "12" | "24";
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY";
  confirmDelete: boolean;
  remember: boolean;
};

export const generalCookie = (id: string) => "nq-general-" + id;
export const lastPageCookie = (id: string) => "nq-last-" + id;

// Accept only the known choices, even when a browser has an old or invalid cookie.
export function parseGeneral(raw?: string): GeneralPreferences {
  let data: Partial<GeneralPreferences> = {};
  try {
    if (raw) data = JSON.parse(raw) ?? {};
  } catch {
    // Use defaults until the next save.
  }
  return {
    taskFilter: data.taskFilter === "ACTIVE" || data.taskFilter === "COMPLETED" ? data.taskFilter : "ALL",
    taskSort: data.taskSort === "ASC" ? "ASC" : "DESC",
    weekStart: data.weekStart === "mon" ? "mon" : "sun",
    timeFormat: data.timeFormat === "24" ? "24" : "12",
    dateFormat: data.dateFormat === "DD/MM/YYYY" ? "DD/MM/YYYY" : "MM/DD/YYYY",
    confirmDelete: data.confirmDelete !== false,
    remember: data.remember === true,
  };
}
