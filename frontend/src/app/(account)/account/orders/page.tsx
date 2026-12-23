import type { Metadata } from "next";
import { OrdersClient } from "@/components/account";

export const metadata: Metadata = {
  title: "Order History",
  description: "Browse and filter your ShopSphere demo order history.",
};

export default function AccountOrdersPage() {
  return <OrdersClient />;
}
