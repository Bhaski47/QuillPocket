import { mainNavDataType, settingNavDataType } from "@/types";

export const mainNavData: mainNavDataType = [
  {
    name: "Calendar",
    path: "/calendar",
    icon: "IoCalendarOutline",
    iconLibrary: "io5",
  },
  {
    name: "My Tasks",
    path: "/my-task",
    icon: "MdTaskAlt",
    iconLibrary: "md",
  },
  {
    name: "Notes",
    path: "/notes",
    icon: "IoDocumentTextOutline",
    iconLibrary: "io5",
  },
  {
    name: "Tags",
    path: "/tags",
    icon: "IoPricetagsOutline",
    iconLibrary: "io5",
  },
  {
    name: "Settings",
    path: "/settings",
    icon: "MdOutlineSettings",
    iconLibrary: "md",
  },
];

export const settingNavData: settingNavDataType = [
  {
    name: "Details",
    path: "/profile-details"
  },
  {
    name: "Personal",
    path: "/personal-details"
  },
  {
    name: "Appearance",
    path: "/appearance"
  },
  {
    name: "Account",
    path: "/account-details"
  },
];

