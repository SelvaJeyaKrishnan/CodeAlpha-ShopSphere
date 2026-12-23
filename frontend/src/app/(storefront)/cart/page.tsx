import type { Metadata } from "next";
import { CartClient } from "@/components/cart";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description:
    "Review items in your ShopSphere shopping bag, update quantities, apply a demo promo code, and view your estimated order summary.",
};

export default function CartPage() {
  return <CartClient />;
}
