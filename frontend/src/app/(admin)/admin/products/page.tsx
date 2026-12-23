import type { Metadata } from "next";
import { ProductsClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Product Management",
};

export default function AdminProductsPage() {
  return <ProductsClient />;
}
