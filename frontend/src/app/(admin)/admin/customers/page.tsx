import type { Metadata } from "next";
import { CustomersClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Customer Directory",
};

export default function AdminCustomersPage() {
  return <CustomersClient />;
}
