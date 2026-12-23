import type { Metadata } from "next";
import { LiveProductView } from "@/components/product/live-product-view";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const readable = decodeURIComponent(slug)
    .split("-")
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : part))
    .join(" ");

  return {
    title: readable,
    description: `View live pricing, availability, and specifications for ${readable} on ShopSphere.`,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  return <LiveProductView slug={decodeURIComponent(slug)} />;
}
