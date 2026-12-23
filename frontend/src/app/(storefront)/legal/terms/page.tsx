import type { Metadata } from "next";
import { LegalDocumentClient } from "@/components/legal";
import { TERMS_DOCUMENT } from "@/data/legal";

export const metadata: Metadata = {
  title: "Terms of Service (Draft Sample)",
  description:
    "Sample draft Terms of Service for the ShopSphere e-commerce prototype. Not legally reviewed or binding.",
};

export default function TermsOfServicePage() {
  return <LegalDocumentClient document={TERMS_DOCUMENT} />;
}
