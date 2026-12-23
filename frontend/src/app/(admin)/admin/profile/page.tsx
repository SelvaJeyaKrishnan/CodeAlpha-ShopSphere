import type { Metadata } from "next";
import { AdminProfileClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Admin Profile",
};

export default function AdminProfilePage() {
  return <AdminProfileClient />;
}
