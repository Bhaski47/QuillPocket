"use client";
import { useGeneral } from "@/provider/GeneralProvider";
import moment from "moment";
import { useUserStore } from "@/store/useUserStore";
import Divider from "@/utils/Divider";
import { toast } from "@/utils/toast";
import InputButton from "@/utils/InputButton";
import { Button } from "@heroui/react";
import axios from "axios";
import React, { useState } from "react";

export default function PersonalContent() {
  const { prefs } = useGeneral();
  const storeName = useUserStore((s) => s.name);
  const storeGender = useUserStore((s) => s.gender);
  const storeBirthday = useUserStore((s) => s.birthday);
  const storeCity = useUserStore((s) => s.city);
  const storeCountry = useUserStore((s) => s.country);
  const storePhone = useUserStore((s) => s.phone);

  const [name, setName] = useState(storeName ?? "");
  const [gender, setGender] = useState(storeGender ?? "");
  // Older profiles may contain free text. Only convert unambiguous stored dates.
  const storedDate = moment(storeBirthday, "YYYY-MM-DD", true);
  const birthdayText = storedDate.isValid() ? storedDate.format(prefs.dateFormat) : storeBirthday ?? "";
  const [birthday, setBirthday] = useState(birthdayText);
  const [city, setCity] = useState(storeCity ?? "");
  const [country, setCountry] = useState(storeCountry ?? "");
  const [phone, setPhone] = useState(storePhone ?? "");
  const [isLoading, setIsLoading] = useState(false);

  const hasChanges =
    name !== (storeName ?? "") ||
    gender !== (storeGender ?? "") ||
    birthday !== birthdayText ||
    city !== (storeCity ?? "") ||
    country !== (storeCountry ?? "") ||
    phone !== (storePhone ?? "");

  return (
    <main className="">
      <div className="py-8 px-4 sm:px-8 flex flex-col">
        <h2 className="text-lg font-bold">Basic Info</h2>
        <p className="font-bold sm:w-1/4 text-textSecondary min-w-0">
          Only your name can be shared if you enable it in Details.
        </p>
        <div className="flex flex-row w-4/2 gap-x-52 gap-y-3 flex-wrap mt-5">
          <InputButton
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <InputButton
            placeholder="Gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          />
          <InputButton
            placeholder="Birthday"
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
          />
          <InputButton
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <InputButton
            placeholder="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
        </div>
      </div>
      <Divider />
      <div className="py-8 px-4 sm:px-8 flex flex-col">
        <h2 className="text-lg font-bold">Contact Info</h2>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <p className="font-bold sm:w-1/4 text-textSecondary min-w-0">
            Your phone number stays private.
          </p>
        </div>
        <InputButton
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <Divider />
      {hasChanges && (
        <div className="flex justify-end gap-10 w-10/12 my-6">
          <Button
            color="default"
            variant="bordered"
            className="rounded-lg"
            onPress={() => {
              setName(storeName ?? "");
              setGender(storeGender ?? "");
              setBirthday(birthdayText);
              setCity(storeCity ?? "");
              setCountry(storeCountry ?? "");
              setPhone(storePhone ?? "");
            }}
          >
            Cancel
          </Button>
          <Button
            color="default"
            variant="bordered"
            className="rounded-lg bg-light-buttonPrimary dark:bg-dark-buttonPrimary text-white border-light-buttonPrimary dark:border-x-dark-buttonPrimary"
            isLoading={isLoading}
            onPress={async () => {
              setIsLoading(true);
              try {
                const date = moment(birthday.trim(), [prefs.dateFormat, "YYYY-MM-DD"], true);
                const fields = {
                  name: name.trim(), gender: gender.trim(), birthday: birthday === birthdayText ? storeBirthday ?? "" : date.isValid() ? date.format("YYYY-MM-DD") : birthday.trim(),
                  city: city.trim(), country: country.trim(), phone: phone.trim(),
                };
                await axios.put("/api/user/updateUserDetails", fields);
                useUserStore.setState(fields);
                setName(fields.name);
                setGender(fields.gender);
                if (birthday !== birthdayText) setBirthday(date.isValid() ? date.format(prefs.dateFormat) : fields.birthday);
                setCity(fields.city);
                setCountry(fields.country);
                setPhone(fields.phone);
              } catch {
                toast.error("Save failed", "Check your details and try again.");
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
