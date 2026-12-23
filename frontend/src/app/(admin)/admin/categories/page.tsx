import type { Metadata } from "next";
import { CategoriesClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Category Management",
};

export default function AdminCategoriesPage() {
  return <CategoriesClient />;
}
