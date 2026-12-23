import type { Metadata } from "next";
import { LegalDocumentClient } from "@/components/legal";
import { PRIVACY_DOCUMENT } from "@/data/legal";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft Sample)",
  description:
    "Sample draft Privacy Policy for the ShopSphere e-commerce prototype. Not legally reviewed or binding.",
};

export default function PrivacyPolicyPage() {
  return <LegalDocumentClient document={PRIVACY_DOCUMENT} />;
}
