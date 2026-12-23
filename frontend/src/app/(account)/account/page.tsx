import type { Metadata } from "next";
import { DashboardClient } from "@/components/account";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "View your ShopSphere account overview, recent demo orders, wishlist summary, and default address.",
};

export default function AccountDashboardPage() {
  return <DashboardClient />;
}
