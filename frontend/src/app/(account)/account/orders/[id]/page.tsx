import type { Metadata } from "next";
import { OrderDetailClient } from "@/components/account";

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: OrderDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Order #${decodeURIComponent(id)}`,
    description: "View ShopSphere demo order details, delivery timeline, and summary.",
  };
}

export default async function AccountOrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const { id } = await params;
  return <OrderDetailClient orderId={decodeURIComponent(id)} />;
}
