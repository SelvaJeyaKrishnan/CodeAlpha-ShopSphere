import type { Metadata } from "next";
import { ProductForm } from "@/components/admin";

export const metadata: Metadata = {
  title: "Edit Product",
};

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductForm mode="edit" productId={decodeURIComponent(id)} />;
}
