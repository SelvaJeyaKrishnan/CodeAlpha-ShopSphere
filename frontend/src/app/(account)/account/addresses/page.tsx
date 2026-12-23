import type { Metadata } from "next";
import { AddressesClient } from "@/components/account";

export const metadata: Metadata = {
  title: "Saved Addresses",
  description: "Add, edit, remove, and manage your ShopSphere demo shipping addresses.",
};

export default function AccountAddressesPage() {
  return <AddressesClient />;
}
