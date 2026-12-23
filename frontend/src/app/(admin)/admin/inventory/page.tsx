import type { Metadata } from "next";
import { InventoryClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Inventory Control",
};

export default function AdminInventoryPage() {
  return <InventoryClient />;
}
