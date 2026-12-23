import type { Metadata } from "next";
import { ConfirmationClient } from "@/components/checkout";

export const metadata: Metadata = {
  title: "Order Confirmation",
  description:
    "Review your ShopSphere demo order confirmation summary and reference number.",
};

export default function ConfirmationPage() {
  return <ConfirmationClient />;
}
