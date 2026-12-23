import type { Metadata } from "next";
import { SettingsClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Store Settings",
};

export default function AdminSettingsPage() {
  return <SettingsClient />;
}
