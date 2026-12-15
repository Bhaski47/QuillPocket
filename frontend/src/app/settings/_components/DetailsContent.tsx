"use client";
import Divider from "@/utils/Divider";
import React, { useState } from "react";
import { Textarea } from "@heroui/input";
import ProfileLink from "./ProfileLink";
import { Button } from "@heroui/react";
import { useUserStore } from "@/store/useUserStore";
import axios from "axios";
import { toast } from "@/utils/toast";

export default function DetailsContent() {
  const storeDescription = useUserStore((s) => s.description);
  const storedSharing = useUserStore((s) => s.shareProfile);
  const userName = useUserStore((s) => s.userName);
  const [draft, setDraft] = useState<string>();
  const [sharing, setSharing] = useState<boolean>();
  const description = draft ?? storeDescription;
  const shareProfile = sharing ?? storedSharing;
  const hasChanges = description !== storeDescription || shareProfile !== storedSharing;
  const [isLoading, setIsLoading] = useState(false);
  return (
    <main className=" w-full">
      <div className="py-8 px-4 sm:px-8 overflow-hidden">
        <header className="text-lg font-bold">Profile Details</header>
        <p className="font-bold text-textSecondary">
          You can change your profile settings here seamlessly.
        </p>
      </div>
      <Divider />
      <section className="px-4 py-8 sm:px-8" aria-labelledby="public-profile">
        <h2 id="public-profile" className="text-lg font-bold">Public Profile</h2>
        <div className="mt-2 flex flex-col gap-4 md:flex-row">
          <p className="text-[15px] leading-6 text-zinc-600 dark:text-dark-textSecondary md:w-1/4 md:shrink-0">
            Anyone with the link can see your username and task counts. Your contact details stay private.
          </p>
          <div className="w-full min-w-0 max-w-xl">
            <ProfileLink username={userName} />
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-[15px] leading-6">
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-light-buttonPrimary focus-visible:ring-2 focus-visible:ring-light-buttonPrimary"
                checked={shareProfile} onChange={(e) => setSharing(e.target.checked)} />
              Include my name and bio
            </label>
          </div>
        </div>
      </section>
      <Divider />
      <div className="py-8 px-4 sm:px-8 flex flex-col">
        <header className="text-lg font-bold">Bio Description</header>
        <div className="flex flex-col sm:flex-row gap-4">
          <p className="font-bold sm:w-1/4 text-textSecondary min-w-0">
            This will be your short story so keep it short.
          </p>
          <Textarea
            disableAnimation
            disableAutosize
            classNames={{
              base: "max-w-sm mt-[-10px] ",
              input: "resize-y max-h-[10rem] min-h-[5rem]",
            }}
            placeholder="Enter your description"
            variant="bordered"
            value={description}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
      </div>
      <Divider />
      {hasChanges && (
        <div className="flex justify-end gap-10 w-10/12 py-6">
          <Button onPress={() => { setDraft(undefined); setSharing(undefined); }} color="default" variant="bordered" className=" rounded-lg">
            Cancel
          </Button>
          <Button
            color="default"
            variant="bordered"
            className=" rounded-lg bg-light-buttonPrimary dark:bg-dark-buttonPrimary text-white border-light-buttonPrimary dark:border-x-dark-buttonPrimary"
            isLoading={isLoading}
            onPress={async () => {
              setIsLoading(true);
              try {
                await axios.put("/api/user/updateUserDetails", { description, shareProfile });
                useUserStore.setState({ description: description.trim(), shareProfile });
                setDraft(undefined);
                setSharing(undefined);
              } catch {
                toast.error("Save failed", "Please try again.");
              } finally {
                setIsLoading(false);
              }
            }}
          >
            Save Changes
          </Button>
        </div>
      )}
    </main>
  );
}
