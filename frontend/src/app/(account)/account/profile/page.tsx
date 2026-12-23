import type { Metadata } from "next";
import { ProfileClient } from "@/components/account";

export const metadata: Metadata = {
  title: "Profile Management",
  description: "Update your ShopSphere personal information and currency preference.",
};

export default function AccountProfilePage() {
  return <ProfileClient />;
}
