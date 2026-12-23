import "dotenv/config";
import bcrypt from "bcrypt";
import { DeliveryMethod, OrderStatus, PaymentStatus, PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  {
    name: "Electronics",
    slug: "electronics",
    description: "Audio, laptops, smartphones, and smart home hardware.",
    imageUrl: "/images/cat_electronics.png",
    sortOrder: 1,
    isActive: true,
  },
  {
    name: "Fashion",
    slug: "fashion",
    description: "Minimalist apparel, outerwear, and seasonal footwear.",
    imageUrl: "/images/cat_fashion.png",
    sortOrder: 2,
    isActive: true,
  },
  {
    name: "Home & Living",
    slug: "home",
    description: "Ceramics, lighting, desk accessories, and textiles.",
    imageUrl: "/images/cat_home.png",
    sortOrder: 3,
    isActive: true,
  },
  {
    name: "Beauty",
    slug: "beauty",
    description: "Clean skincare, botanical serums, and daily essentials.",
    imageUrl: "/images/cat_beauty.png",
    sortOrder: 4,
    isActive: true,
  },
  {
    name: "Sports",
    slug: "sports",
    description: "Performance footwear, hydration, and training gear.",
    imageUrl: "/images/cat_sports.png",
    sortOrder: 5,
    isActive: true,
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Timepieces, leather backpacks, and travel organizers.",
    imageUrl: "/images/cat_accessories.png",
    sortOrder: 6,
    isActive: true,
  },
] as const;

/**
 * 14 canonical products mirroring frontend/src/data/catalogue.ts
 * with SKUs, brands, specs, and inventory thresholds from frontend/src/data/admin.ts.
 * All prices are stored in integer cents.
 */
const PRODUCTS = [
  {
    sku: "SS-AUD-088",
    slug: "studio-airbuds-pro-2",
    name: "Studio AirBuds Pro 2",
    brand: "ShopSphere Audio",
    categorySlug: "electronics",
    description:
      "Compact wireless earbuds tuned for balanced studio clarity with adaptive transparency and wireless charging case.",
    priceCents: 19900,
    compareAtPriceCents: 27900,
    stockQuantity: 18,
    reorderThreshold: 20,
    isActive: true,
    isFeatured: true,
    isTrending: true,
    isBestSeller: false,
    isNew: false,
    ratingAverage: 4.8,
    reviewCount: 12500,
    imageUrls: ["/images/prod_earbuds.png"],
    specs: [
      { label: "Water Resistance", value: "IPX4" },
      { label: "Case Battery", value: "30 Hours" },
    ],
  },
  {
    sku: "SS-ACC-219",
    slug: "apex-chrono-watch-7",
    name: "Apex Chrono Watch 7",
    brand: "ShopSphere Horology",
    categorySlug: "electronics",
    description:
      "Brushed anodized smartwatch pairing precision health telemetry with minimalist chronograph dials.",
    priceCents: 24900,
    compareAtPriceCents: 36900,
    stockQuantity: 4,
    reorderThreshold: 15,
    isActive: true,
    isFeatured: true,
    isTrending: true,
    isBestSeller: false,
    isNew: false,
    ratingAverage: 4.7,
    reviewCount: 8900,
    imageUrls: ["/images/prod_watch.png"],
    specs: [
      { label: "Display", value: "Sapphire OLED" },
      { label: "Battery Life", value: "Up to 7 Days" },
    ],
  },
  {
    sku: "SS-FAS-209",
    slug: "court-classic-leather-07",
    name: "Court Classic Leather '07",
    brand: "ShopSphere Atelier",
    categorySlug: "fashion",
    description:
      "Low-profile full-grain white leather sneaker with cushioned midsole and timeless architectural silhouette.",
    priceCents: 8900,
    compareAtPriceCents: 14900,
    stockQuantity: 9,
    reorderThreshold: 12,
    isActive: true,
    isFeatured: false,
    isTrending: true,
    isBestSeller: false,
    isNew: false,
    ratingAverage: 4.6,
    reviewCount: 7200,
    imageUrls: ["/images/prod_sneaker.png"],
    specs: [
      { label: "Upper", value: "Full-Grain Leather" },
      { label: "Origin", value: "Portugal" },
    ],
  },
  {
    sku: "SS-ELE-705",
    slug: "nextgen-pro-console-slim",
    name: "NextGen Pro Console Slim",
    brand: "ShopSphere Play",
    categorySlug: "electronics",
    description:
      "Ultra-fast 4K gaming console in a streamlined chassis bundled with wireless haptic controller.",
    priceCents: 44900,
    compareAtPriceCents: 55900,
    stockQuantity: 22,
    reorderThreshold: 8,
    isActive: true,
    isFeatured: false,
    isTrending: true,
    isBestSeller: false,
    isNew: false,
    ratingAverage: 4.8,
    reviewCount: 6100,
    imageUrls: ["/images/prod_console.png"],
    specs: [
      { label: "Storage", value: "1 TB NVMe SSD" },
      { label: "Output", value: "4K / 120 fps" },
    ],
  },
  {
    sku: "SS-AUD-104",
    slug: "acoustic-studio-xm5",
    name: "Acoustic Studio XM5",
    brand: "ShopSphere Audio",
    categorySlug: "electronics",
    description:
      "Flagship over-ear active noise-cancelling headphones with plush acoustic ear cushions and 30-hour battery life.",
    priceCents: 27900,
    compareAtPriceCents: 39900,
    stockQuantity: 48,
    reorderThreshold: 10,
    isActive: true,
    isFeatured: true,
    isTrending: false,
    isBestSeller: true,
    isNew: false,
    ratingAverage: 4.8,
    reviewCount: 15200,
    imageUrls: ["/images/prod_headphones.png"],
    specs: [
      { label: "Driver Size", value: "40 mm Dynamic" },
      { label: "Battery Life", value: "Up to 30 Hours" },
    ],
  },
  {
    sku: "SS-ELE-512",
    slug: "titanium-flagship-16",
    name: "Titanium Flagship 16",
    brand: "ShopSphere Mobile",
    categorySlug: "electronics",
    description:
      "Grade-5 titanium 5G smartphone featuring pro triple-lens optics and all-day adaptive display efficiency.",
    priceCents: 89900,
    compareAtPriceCents: 99900,
    stockQuantity: 34,
    reorderThreshold: 10,
    isActive: true,
    isFeatured: true,
    isTrending: false,
    isBestSeller: true,
    isNew: false,
    ratingAverage: 4.7,
    reviewCount: 22400,
    imageUrls: ["/images/prod_phone.png"],
    specs: [
      { label: "Frame", value: "Grade-5 Titanium" },
      { label: "Storage", value: "256 GB" },
    ],
  },
  {
    sku: "SS-ELE-601",
    slug: "cinema-oled-evo-55",
    name: 'Cinema OLED Evo 55"',
    brand: "ShopSphere Display",
    categorySlug: "electronics",
    description:
      "55-inch self-lit 4K OLED television delivering reference-grade contrast, cinema HDR, and razor-thin bezels.",
    priceCents: 129900,
    compareAtPriceCents: 159900,
    stockQuantity: 16,
    reorderThreshold: 6,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: true,
    isNew: false,
    ratingAverage: 4.8,
    reviewCount: 8500,
    imageUrls: ["/images/prod_tv.png"],
    specs: [
      { label: "Resolution", value: "4K 120 Hz OLED" },
      { label: "HDR", value: "Dolby Vision IQ" },
    ],
  },
  {
    sku: "SS-ACC-441",
    slug: "nomad-commuter-pack",
    name: "Nomad Commuter Pack",
    brand: "ShopSphere Carry",
    categorySlug: "accessories",
    description:
      "Weather-resistant matte black daily backpack with padded 16-inch laptop sleeve and structured carry handle.",
    priceCents: 7800,
    compareAtPriceCents: 11000,
    stockQuantity: 7,
    reorderThreshold: 12,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: true,
    isNew: false,
    ratingAverage: 4.7,
    reviewCount: 6300,
    imageUrls: ["/images/prod_backpack.png"],
    specs: [
      { label: "Capacity", value: "24 Liters" },
      { label: "Material", value: "Ballistic Nylon" },
    ],
  },
  {
    sku: "SS-ELE-810",
    slug: "studio-ultrabook-14",
    name: "Studio Ultrabook 14",
    brand: "ShopSphere Compute",
    categorySlug: "electronics",
    description:
      "CNC-machined aluminum ultrabook engineered for quiet all-day creative work and crisp color accuracy.",
    priceCents: 114900,
    compareAtPriceCents: null,
    stockQuantity: 14,
    reorderThreshold: 6,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    isNew: true,
    ratingAverage: 4.9,
    reviewCount: 410,
    imageUrls: ["/images/cat_electronics.png"],
    specs: [
      { label: "Display", value: '14" Liquid Retina' },
      { label: "Chassis", value: "CNC Aluminum" },
    ],
  },
  {
    sku: "SS-ACC-520",
    slug: "atelier-cognac-tote",
    name: "Atelier Cognac Tote",
    brand: "ShopSphere Carry",
    categorySlug: "accessories",
    description:
      "Structured cognac leather tote crafted with reinforced stitching, magnetic closure, and organized interior pockets.",
    priceCents: 22500,
    compareAtPriceCents: null,
    stockQuantity: 19,
    reorderThreshold: 8,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    isNew: true,
    ratingAverage: 4.8,
    reviewCount: 290,
    imageUrls: ["/images/cat_accessories.png"],
    specs: [
      { label: "Material", value: "Full-Grain Leather" },
      { label: "Closure", value: "Magnetic Snap" },
    ],
  },
  {
    sku: "SS-HOM-310",
    slug: "nordic-lounge-armchair",
    name: "Nordic Lounge Armchair",
    brand: "ShopSphere Home",
    categorySlug: "home",
    description:
      "Modern charcoal upholstered accent armchair supported by tapered solid walnut legs for calm living spaces.",
    priceCents: 42000,
    compareAtPriceCents: null,
    stockQuantity: 11,
    reorderThreshold: 5,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    isNew: true,
    ratingAverage: 4.7,
    reviewCount: 185,
    imageUrls: ["/images/cat_home.png"],
    specs: [
      { label: "Frame", value: "Solid Walnut" },
      { label: "Fabric", value: "Performance Linen" },
    ],
  },
  {
    sku: "SS-BEA-112",
    slug: "botanical-serum-lip-edit",
    name: "Botanical Serum & Lip Edit",
    brand: "ShopSphere Beauty",
    categorySlug: "beauty",
    description:
      "Curated skincare and colour duo pairing a nourishing amber-glass serum with satin matte lipstick.",
    priceCents: 9400,
    compareAtPriceCents: null,
    stockQuantity: 41,
    reorderThreshold: 12,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    isNew: true,
    ratingAverage: 4.9,
    reviewCount: 530,
    imageUrls: ["/images/cat_beauty.png"],
    specs: [
      { label: "Volume", value: "30 ml Serum" },
      { label: "Formula", value: "Cruelty-Free" },
    ],
  },
  {
    sku: "SS-FAS-315",
    slug: "velocity-knit-runner",
    name: "Velocity Knit Runner",
    brand: "ShopSphere Atelier",
    categorySlug: "fashion",
    description:
      "Breathable engineered knit sneaker in monochrome black with tonal leather overlays for city commuting.",
    priceCents: 14000,
    compareAtPriceCents: 16500,
    stockQuantity: 26,
    reorderThreshold: 10,
    isActive: true,
    isFeatured: false,
    isTrending: true,
    isBestSeller: false,
    isNew: false,
    ratingAverage: 4.8,
    reviewCount: 980,
    imageUrls: ["/images/cat_fashion.png"],
    specs: [
      { label: "Upper", value: "Engineered Knit" },
      { label: "Midsole", value: "Dual-Density Foam" },
    ],
  },
  {
    sku: "SS-SPT-101",
    slug: "pro-court-leather-ball",
    name: "Pro Court Leather Basketball",
    brand: "ShopSphere Sport",
    categorySlug: "sports",
    description:
      "Official-size composite pebble leather basketball designed for consistent grip on indoor hardwood courts.",
    priceCents: 6800,
    compareAtPriceCents: null,
    stockQuantity: 0,
    reorderThreshold: 10,
    isActive: true,
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    isNew: true,
    ratingAverage: 4.4,
    reviewCount: 320,
    imageUrls: ["/images/cat_sports.png"],
    specs: [
      { label: "Size", value: "Official Size 7" },
      { label: "Surface", value: "Indoor Hardwood" },
    ],
  },
] as const;

function getSaltRounds(): number {
  const parsed = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);
  if (!Number.isFinite(parsed)) return 12;
  return Math.min(15, Math.max(10, Math.floor(parsed)));
}

async function seedStoreSettings(): Promise<void> {
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "ShopSphere",
      supportEmail: "support@shopsphere.example.com",
      currency: "USD",
      defaultShippingCents: 1500,
      freeShippingThresholdCents: 15000,
      codEnabled: true,
    },
  });
}

async function seedCatalog(): Promise<Map<string, string>> {
  const categoryIdBySlug = new Map<string, string>();

  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
      },
    });
    categoryIdBySlug.set(saved.slug, saved.id);
  }

  const productIdBySku = new Map<string, string>();

  for (const prod of PRODUCTS) {
    const categoryId = categoryIdBySlug.get(prod.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug "${prod.categorySlug}".`);
    }

    const saved = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        slug: prod.slug,
        name: prod.name,
        brand: prod.brand,
        description: prod.description,
        priceCents: prod.priceCents,
        compareAtPriceCents: prod.compareAtPriceCents,
        stockQuantity: prod.stockQuantity,
        reorderThreshold: prod.reorderThreshold,
        specs: [...prod.specs],
        isActive: prod.isActive,
        isFeatured: prod.isFeatured,
        isTrending: prod.isTrending,
        isBestSeller: prod.isBestSeller,
        isNew: prod.isNew,
        ratingAverage: prod.ratingAverage,
        reviewCount: prod.reviewCount,
        imageUrls: [...prod.imageUrls],
        categoryId,
      },
      create: {
        sku: prod.sku,
        slug: prod.slug,
        name: prod.name,
        brand: prod.brand,
        description: prod.description,
        priceCents: prod.priceCents,
        compareAtPriceCents: prod.compareAtPriceCents,
        stockQuantity: prod.stockQuantity,
        reorderThreshold: prod.reorderThreshold,
        specs: [...prod.specs],
        isActive: prod.isActive,
        isFeatured: prod.isFeatured,
        isTrending: prod.isTrending,
        isBestSeller: prod.isBestSeller,
        isNew: prod.isNew,
        ratingAverage: prod.ratingAverage,
        reviewCount: prod.reviewCount,
        imageUrls: [...prod.imageUrls],
        categoryId,
      },
    });
    productIdBySku.set(saved.sku, saved.id);
  }

  return productIdBySku;
}

async function seedOptionalDemoUsers(productIdBySku: Map<string, string>): Promise<void> {
  if (process.env.SEED_DEMO_USERS !== "true") {
    console.log("Skipping demo user seeding (SEED_DEMO_USERS != true).");
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo users when NODE_ENV=production.");
  }

  const saltRounds = getSaltRounds();
  const adminEmail = process.env.SEED_DEMO_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_DEMO_ADMIN_PASSWORD;
  const customerEmail = process.env.SEED_DEMO_CUSTOMER_EMAIL?.trim().toLowerCase();
  const customerPassword = process.env.SEED_DEMO_CUSTOMER_PASSWORD;

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, saltRounds);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        fullName: "Alex Rivera",
        role: UserRole.store_admin,
        isActive: true,
      },
      create: {
        email: adminEmail,
        passwordHash,
        fullName: "Alex Rivera",
        phone: "+1 (415) 555-0192",
        role: UserRole.store_admin,
        isActive: true,
        termsAcceptedAt: new Date(),
      },
    });
    console.log("Upserted demo admin user (email configured via env).");
  }

  if (customerEmail && customerPassword) {
    const passwordHash = await bcrypt.hash(customerPassword, saltRounds);
    const customer = await prisma.user.upsert({
      where: { email: customerEmail },
      update: {
        fullName: "Maya Lin",
        role: UserRole.customer,
        isActive: true,
      },
      create: {
        email: customerEmail,
        passwordHash,
        fullName: "Maya Lin",
        phone: "+1 (415) 890-3321",
        role: UserRole.customer,
        isActive: true,
        termsAcceptedAt: new Date(),
      },
    });

    const addressSnapshot = {
      recipientName: "Maya Lin",
      line1: "742 Valencia Street",
      line2: "Apt 4B",
      city: "San Francisco",
      state: "CA",
      postalCode: "94110",
      countryCode: "US",
      phone: "+1 (415) 890-3321",
    };

    const existingAddress = await prisma.address.findFirst({
      where: { userId: customer.id, line1: addressSnapshot.line1 },
    });

    const address =
      existingAddress ??
      (await prisma.address.create({
        data: {
          userId: customer.id,
          label: "Home",
          ...addressSnapshot,
          isDefault: true,
        },
      }));

    const headphonesId = productIdBySku.get("SS-AUD-104");
    const watchId = productIdBySku.get("SS-ACC-219");

    if (headphonesId && watchId) {
      await prisma.order.upsert({
        where: { orderNumber: "SS-84920" },
        update: {},
        create: {
          orderNumber: "SS-84920",
          userId: customer.id,
          shippingAddressId: address.id,
          shippingAddressSnapshot: addressSnapshot,
          status: OrderStatus.shipped,
          paymentStatus: PaymentStatus.paid,
          paymentMethodLabel: "Simulated Card (Demo Record)",
          deliveryMethod: DeliveryMethod.standard,
          trackingNote: "Demo courier transit · Ref DEMO-TRK-9910",
          subtotalCents: 52800,
          discountCents: 0,
          shippingCents: 0,
          taxCents: 0,
          totalCents: 52800,
          currency: "USD",
          items: {
            create: [
              {
                productId: headphonesId,
                sku: "SS-AUD-104",
                productName: "Acoustic Studio XM5",
                variantLabel: "Matte Charcoal",
                imageUrl: "/images/prod_headphones.png",
                unitPriceCents: 27900,
                quantity: 1,
                lineTotalCents: 27900,
              },
              {
                productId: watchId,
                sku: "SS-ACC-219",
                productName: "Apex Chrono Watch 7",
                variantLabel: "Brushed Titanium",
                imageUrl: "/images/prod_watch.png",
                unitPriceCents: 24900,
                quantity: 1,
                lineTotalCents: 24900,
              },
            ],
          },
        },
      });
    }

    console.log("Upserted demo customer user, default address, and sample order.");
  }
}

async function main(): Promise<void> {
  await seedStoreSettings();
  const productIdBySku = await seedCatalog();
  await seedOptionalDemoUsers(productIdBySku);

  console.log(
    `Seed complete: ${CATEGORIES.length} categories, ${productIdBySku.size} products, 1 store_settings singleton.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
