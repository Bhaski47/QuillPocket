"use client";
import { useUserStore } from "@/store/useUserStore";
import { User } from "@/types";
import { useEffect } from "react";

export default function UserStoreInit({ user }: { user: User }) {
  useEffect(() => {
    useUserStore.setState({
      name: user.name ?? "",
      gender: user.gender ?? "",
      birthday: user.birthday ?? "",
      city: user.city ?? "",
      country: user.country ?? "",
      phone: user.phone ?? "",
      email: user.email ?? "",
      userName: user.username ?? "",
      shareProfile: user.shareProfile ?? false,
      description: user.description ?? "",
    });
  }, [user]);

  return null;
}
