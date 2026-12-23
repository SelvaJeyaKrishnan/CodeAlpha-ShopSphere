import type { Metadata } from "next";
import { OrdersClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Order Management",
};

export default function AdminOrdersPage() {
  return <OrdersClient />;
}
