"use client";
import { Tab, Tabs } from "@heroui/tabs";
import { useState } from "react";
import { useIsSSR } from "@react-aria/ssr";
import GeneralContent from "./GeneralContent";
import DetailsContent from "./DetailsContent";
import PersonalContent from "./PersonalContent";
import AppearanceContent from "./AppearanceContent";
import NotesSettings from "./NotesSettings";
import AccountContent from "./AccountContent";
import SupportContent from "./SupportContent";
import { TabNavigateProps } from "@/types";

export default function TabNavigate({ userDetails }: TabNavigateProps) {
  const isSSR = useIsSSR();
  const [activeKey, setActiveKey] = useState("General");

  return (
    <div inert={isSSR}>
      <div className="w-full px-4 sm:px-8 border-b border-light-borderDivider dark:border-dark-borderDivider">
        <Tabs
          variant={"underlined"}
          aria-label="Settings"
          classNames={{
            base: "flex max-w-full",
            tabList: "max-w-full overflow-x-auto overflow-y-hidden gap-6 pb-0 px-0",
            cursor: "bg-light-buttonPrimary dark:bg-dark-buttonPrimary",
            tab: "w-auto h-11 px-0 text-sm sm:text-base font-semibold shrink-0",
          }}
          selectedKey={activeKey}
          onSelectionChange={(k) => setActiveKey(k as string)}
        >
          <Tab key="General" title="General" />
          <Tab key="Details" title="Details" />
          <Tab key="Personal" title="Personal" />
          <Tab key="Appearance" title="Appearance" />
          <Tab key="Notes" title="Notes" />
          <Tab key="Account" title="Account" />
          <Tab key="Support" title="Support" />
        </Tabs>
      </div>
      <section key={activeKey} className="settings-panel ui-panel mx-4 my-5 max-w-4xl sm:mx-8">
        {activeKey === "General" && (
          <GeneralContent />
        )}
        {activeKey === "Details" && (
          <DetailsContent />
        )}
        {activeKey === "Personal" && <PersonalContent />}
        {activeKey === "Appearance" && <AppearanceContent />}
        {activeKey === "Notes" && <NotesSettings enabled={userDetails.noteAutosave ?? false} />}
        {activeKey === "Account" && (
          <AccountContent userDetails={userDetails} />
        )}
        {activeKey === "Support" && <SupportContent />}
      </section>
    </div>
  );
}
