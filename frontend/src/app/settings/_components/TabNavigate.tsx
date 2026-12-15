"use client";
import { Tab, Tabs } from "@heroui/tabs";
import { useState } from "react";
import DetailsContent from "./DetailsContent";
import PersonalContent from "./PersonalContent";
import AppearanceContent from "./AppearanceContent";
import NotesSettings from "./NotesSettings";
import AccountContent from "./AccountContent";
import { TabNavigateProps } from "@/types";

export default function TabNavigate({ userDetails }: TabNavigateProps) {
  const [activeKey, setActiveKey] = useState<string>("Details");

  return (
    <div>
      <div className="w-full px-[1%] border-b-2 border-light-borderDivider dark:border-dark-borderDivider">
        <Tabs
          variant={"underlined"}
          aria-label="Settings"
          classNames={{
            base: "flex max-w-full",
            tabList: "max-w-full overflow-x-auto overflow-y-hidden pb-0",
            cursor: "border-black dark:border-dark-buttonPrimary border-b-2",
          }}
          selectedKey={activeKey}
          onSelectionChange={(k) => setActiveKey(k as string)}
        >
          <Tab key="Details" title="Details" style={{ fontSize: "1.1rem" }} />
          <Tab key="Personal" title="Personal" style={{ fontSize: "1.1rem" }} />
          <Tab
            key="Appearance"
            title="Appearance"
            style={{ fontSize: "1.1rem" }}
          />
          <Tab key="Notes" title="Notes" style={{ fontSize: "1.1rem" }} />
          <Tab key="Account" title="Account" style={{ fontSize: "1.1rem" }} />
        </Tabs>
      </div>
      <section className="">
        {activeKey === "Details" && (
          <DetailsContent />
        )}
        {activeKey === "Personal" && <PersonalContent />}
        {activeKey === "Appearance" && <AppearanceContent />}
        {activeKey === "Notes" && <NotesSettings enabled={userDetails.noteAutosave ?? false} />}
        {activeKey === "Account" && (
          <AccountContent userDetails={userDetails} />
        )}
      </section>
    </div>
  );
}
