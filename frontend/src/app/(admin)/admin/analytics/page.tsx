import type { Metadata } from "next";
import { AnalyticsClient } from "@/components/admin";

export const metadata: Metadata = {
  title: "Analytics & Revenue",
};

export default function AdminAnalyticsPage() {
  return <AnalyticsClient />;
}
