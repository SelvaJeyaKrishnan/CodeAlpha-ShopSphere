import type { Metadata } from "next";
import {
  BrandAdvantages,
  HeroSection,
  TestimonialsSection,
} from "@/components/storefront";
import { LiveHomepageCatalog } from "@/components/storefront/live-homepage-catalog";

export const metadata: Metadata = {
  title: "ShopSphere — Discover More. Live Better.",
  description:
    "Explore curated electronics, tailored fashion, home & living, beauty, sports, and modern everyday essentials from leading international makers.",
};

export default function HomePage() {
  return (
    <main
      id="top"
      className="mx-auto max-w-[1440px] space-y-8 px-4 py-5 md:px-8 lg:space-y-12 lg:px-page-margin lg:py-8"
    >
      <HeroSection />
      <LiveHomepageCatalog />
      <TestimonialsSection />
      <BrandAdvantages />
    </main>
  );
}
