import type { Metadata } from "next";
import { SettingsClient } from "@/components/account";

export const metadata: Metadata = {
  title: "Account Settings",
  description:
    "Manage ShopSphere demo security previews, notification preferences, and sign-out.",
};

export default function AccountSettingsPage() {
  return <SettingsClient />;
}
