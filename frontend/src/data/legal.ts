export interface LegalSection {
  id: string;
  number: number;
  title: string;
  body: string;
  contactEmail?: string;
}

export interface LegalDocument {
  slug: "terms" | "privacy";
  title: string;
  subtitle: string;
  lastUpdated: string;
  disclaimerLead: string;
  disclaimerBody: string;
  crossLinkLabel: string;
  crossLinkHref: string;
  sections: LegalSection[];
}

export const TERMS_DOCUMENT: LegalDocument = {
  slug: "terms",
  title: "Terms of Service",
  subtitle:
    "Please read these sample draft terms carefully before exploring the ShopSphere storefront prototype.",
  lastUpdated: "December 22, 2026",
  disclaimerLead: "Prototype Sample Document:",
  disclaimerBody:
    "This Terms of Service page is a UI/UX design prototype containing draft placeholder legal copy. It is not a legally reviewed or binding agreement and must be replaced with counsel-approved terms prior to launch.",
  crossLinkLabel: "View Privacy Policy",
  crossLinkHref: "/legal/privacy",
  sections: [
    {
      id: "introduction",
      number: 1,
      title: "Introduction",
      body: "Welcome to ShopSphere. These sample Terms of Service illustrate how terms would govern access to and use of the ShopSphere website, mobile experience, and related online shopping services. By browsing the catalog or interacting with account flows in this prototype, you are viewing draft policy text alongside our sample Privacy Policy.",
    },
    {
      id: "eligibility",
      number: 2,
      title: "Eligibility",
      body: "In a production launch, users would be required to be at least 18 years of age, or the age of legal majority in their jurisdiction, to create an account or complete purchases on ShopSphere.",
    },
    {
      id: "account-registration",
      number: 3,
      title: "Account Registration",
      body: "Personalized features such as order tracking, saved addresses, and wishlists are demonstrated through local browser state in this prototype. In production, customers would agree to provide accurate, current, and complete information during registration and keep credentials confidential.",
    },
    {
      id: "user-responsibilities",
      number: 4,
      title: "User Responsibilities",
      body: "ShopSphere is intended solely for lawful personal or authorized commercial shopping purposes. Prohibited activities include automated scraping, attempting to bypass security controls, submitting fraudulent payment details, or interfering with platform availability.",
    },
    {
      id: "product-information",
      number: 5,
      title: "Product Information",
      body: "We aim to display accurate product descriptions, specifications, photography, and pricing across Electronics, Fashion, Home & Living, Beauty, Sports, and Accessories. Minor variations in color or packaging may occur due to display calibration or manufacturer updates. All prototype catalog entries are sample data.",
    },
    {
      id: "orders-and-payments",
      number: 6,
      title: "Orders and Payments",
      body: "In production, orders placed through ShopSphere would be subject to acceptance and inventory availability, with taxes and shipping calculated prior to payment confirmation. This frontend prototype does not process real orders or collect real payment credentials.",
    },
    {
      id: "shipping-and-delivery",
      number: 7,
      title: "Shipping and Delivery",
      body: "Estimated delivery timelines depend on the selected shipping method (Standard or Express) and destination. Free standard shipping thresholds shown in the UI are illustrative demo estimates only.",
    },
    {
      id: "returns-and-refunds",
      number: 8,
      title: "Returns and Refunds",
      body: "Under these sample terms, eligible items in unused, original condition with tags and packaging intact could be returned within 30 days of delivery. Approved refunds would be credited to the original payment method within 5–7 business days of inspection.",
    },
    {
      id: "cancellations",
      number: 9,
      title: "Cancellations",
      body: "Orders in production could be canceled prior to carrier dispatch. Once an order enters fulfillment or ships, cancellation would no longer be available and standard return procedures would apply.",
    },
    {
      id: "intellectual-property",
      number: 10,
      title: "Intellectual Property",
      body: "All ShopSphere trademarks, logos, editorial copy, interface designs, and visual assets are owned by or licensed to ShopSphere and protected under applicable intellectual property laws.",
    },
    {
      id: "limitation-of-liability",
      number: 11,
      title: "Limitation of Liability",
      body: "To the fullest extent permitted by law, ShopSphere would not be liable for indirect, incidental, or consequential damages arising from use of the platform or delays outside reasonable control. Final liability language must be drafted by qualified legal counsel.",
    },
    {
      id: "dispute-resolution",
      number: 12,
      title: "Dispute Resolution",
      body: "Customers are encouraged to contact support first to resolve any order or service concern amicably. Unresolved disputes in a live launch would be governed by applicable consumer protection and arbitration rules in the operating jurisdiction.",
    },
    {
      id: "contact-information",
      number: 13,
      title: "Contact Information",
      body: "Questions about these sample draft Terms of Service may be directed to our placeholder legal contact at legal@shopsphere.example.com or ShopSphere Commerce Inc., 548 Market Street, San Francisco, CA 94104.",
      contactEmail: "legal@shopsphere.example.com",
    },
  ],
};

export const PRIVACY_DOCUMENT: LegalDocument = {
  slug: "privacy",
  title: "Privacy Policy",
  subtitle:
    "How ShopSphere would collect, use, protect, and respect personal information across storefront and account services (draft prototype copy).",
  lastUpdated: "December 22, 2026",
  disclaimerLead: "Prototype Sample Document:",
  disclaimerBody:
    "This Privacy Policy is a UI/UX design prototype containing draft placeholder data-handling copy. It is not a legally reviewed policy and must be replaced with counsel-approved text prior to production use.",
  crossLinkLabel: "View Terms of Service",
  crossLinkHref: "/legal/terms",
  sections: [
    {
      id: "introduction",
      number: 1,
      title: "Introduction",
      body: "ShopSphere values your trust and is committed to protecting privacy. This sample Privacy Policy outlines what data a production storefront would handle when visitors browse, register, or shop, and how privacy preferences would be managed.",
    },
    {
      id: "information-collected",
      number: 2,
      title: "Information Collected",
      body: "A live platform would collect information provided directly (such as account registration and checkout details) as well as basic technical telemetry (browser type, viewport size, and session preferences) to keep the storefront fast and reliable.",
    },
    {
      id: "personal-information",
      number: 3,
      title: "Personal Information",
      body: "Personal information would include full name, email address, mobile phone number, and saved shipping or billing addresses entered in a customer's profile or address book. In this prototype, demo entries remain strictly in local browser storage.",
    },
    {
      id: "order-transaction-information",
      number: 4,
      title: "Order & Transaction Information",
      body: "When real orders are placed in production, platforms record purchased items, SKU quantities, promo codes, shipping selections, and tokenized payment confirmation references. Full payment card numbers are handled exclusively by PCI-compliant processors and are never stored in plain text.",
    },
    {
      id: "cookies-and-tracking",
      number: 5,
      title: "Cookies and Tracking",
      body: "ShopSphere uses local browser storage in this prototype to preserve shopping bag items, wishlist IDs, and demo preferences. In production, essential HTTP-only cookies would manage authenticated sessions alongside any user-consented analytics cookies.",
    },
    {
      id: "how-information-is-used",
      number: 6,
      title: "How Information Is Used",
      body: "Collected information would be used to fulfill orders, send shipping notifications, provide customer support, prevent fraudulent transactions, and—where opted in—deliver seasonal product updates.",
    },
    {
      id: "information-sharing",
      number: 7,
      title: "Information Sharing",
      body: "Under these sample terms, personal data is not sold. Necessary details would be shared solely with trusted fulfillment carriers, payment processors, and cloud infrastructure providers bound by strict confidentiality obligations.",
    },
    {
      id: "data-retention",
      number: 8,
      title: "Data Retention",
      body: "Account and order records would be retained for as long as an account remains active or as required to comply with tax, accounting, and warranty obligations. Prototype data can be cleared at any time by clearing browser site storage.",
    },
    {
      id: "data-security",
      number: 9,
      title: "Data Security",
      body: "In production, ShopSphere is architected to use TLS encryption in transit, bcrypt password hashing, role-based access control (RBAC) separating customer and administrative consoles, and regular security reviews.",
    },
    {
      id: "user-privacy-rights",
      number: 10,
      title: "User Privacy Rights",
      body: "Depending on jurisdiction (e.g., GDPR, CCPA), users may have the right to access, correct, export, or request deletion of personal data. Notification and privacy preferences can be managed inside Account Settings.",
    },
    {
      id: "childrens-privacy",
      number: 11,
      title: "Children's Privacy",
      body: "ShopSphere is not intended for children under 13 (or the applicable age of digital consent), and does not knowingly collect personal information from minors.",
    },
    {
      id: "policy-updates",
      number: 12,
      title: "Policy Updates",
      body: "This policy would be updated periodically to reflect operational or regulatory changes. The 'Last updated' date at the top of the page indicates the most recent draft revision.",
    },
    {
      id: "contact-information",
      number: 13,
      title: "Contact Information",
      body: "For privacy inquiries or data requests regarding this draft policy, placeholder contact details are privacy@shopsphere.example.com or ShopSphere Commerce Inc., 548 Market Street, San Francisco, CA 94104.",
      contactEmail: "privacy@shopsphere.example.com",
    },
  ],
};
