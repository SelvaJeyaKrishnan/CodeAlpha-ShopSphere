import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your ShopSphere demo checkout across shipping, delivery, payment simulation, and order review.",
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
