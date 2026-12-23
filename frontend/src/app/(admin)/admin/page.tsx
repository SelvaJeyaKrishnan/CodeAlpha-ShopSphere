import type { Metadata } from "next";
import { OverviewClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Store Overview",
};

export default function AdminOverviewPage() {
  return <OverviewClient />;
}
