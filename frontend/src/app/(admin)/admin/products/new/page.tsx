import type { Metadata } from "next";
import { ProductForm } from "@/components/admin";

export const metadata: Metadata = {
  title: "Add Product",
};

export default function AdminNewProductPage() {
  return <ProductForm mode="create" />;
}
