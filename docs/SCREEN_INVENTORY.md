# ShopSphere — Screen & Asset Inventory

Extracted and audited from `stitch_shopsphere_premium_commerce_homepage.zip` (57 screen folders, 76 raw image files deduplicated to 16 canonical PNG assets).

## 1. Screen Inventory (57 Total: 36 Customer + 21 Admin)

### A. Customer Storefront, Catalogue & Checkout (12 screens)
| Screen | Desktop Export Folder | Mobile Export Folder | Planned Next.js Route | Route Group |
| :--- | :--- | :--- | :--- | :--- |
| Homepage | `shopsphere_homepage` | `shopsphere_homepage_mobile` | `/` | `(storefront)` |
| Product Catalogue | `shopsphere_product_catalogue` | `shopsphere_product_catalogue_mobile` | `/shop` | `(storefront)` |
| Product Details | `shopsphere_product_details` | `shopsphere_product_details_mobile` | `/product/[slug]` | `(storefront)` |
| Shopping Cart | `shopsphere_shopping_cart` | `shopsphere_shopping_cart_mobile` | `/cart` | `(storefront)` |
| Multi-Step Checkout | `shopsphere_checkout` | `shopsphere_checkout_mobile` | `/checkout` | `(storefront)` |
| Order Confirmation | `shopsphere_order_confirmation` | `shopsphere_order_confirmation_mobile` | `/confirmation` | `(storefront)` |

### B. Customer Authentication (8 screens)
| Screen | Desktop Export Folder | Mobile Export Folder | Planned Next.js Route | Route Group |
| :--- | :--- | :--- | :--- | :--- |
| Sign In | `shopsphere_sign_in` | `shopsphere_sign_in_mobile` | `/auth/sign-in` | `(auth)` |
| Sign Up | `shopsphere_sign_up` | `shopsphere_sign_up_mobile` | `/auth/sign-up` | `(auth)` |
| Forgot Password | `shopsphere_forgot_password` | `shopsphere_forgot_password_mobile` | `/auth/forgot-password` | `(auth)` |
| Reset Password | `shopsphere_reset_password` | `shopsphere_reset_password_mobile` | `/auth/reset-password` | `(auth)` |

### C. Customer Account Management (12 screens)
| Screen | Desktop Export Folder | Mobile Export Folder | Planned Next.js Route | Route Group |
| :--- | :--- | :--- | :--- | :--- |
| Account Dashboard | `shopsphere_account_dashboard` | `shopsphere_account_dashboard_mobile` | `/account` | `(account)` |
| Profile Management | `shopsphere_profile_management` | `shopsphere_profile_management_mobile` | `/account/profile` | `(account)` |
| Order History | `shopsphere_order_history` | `shopsphere_order_history_mobile` | `/account/orders` | `(account)` |
| Order Details | `shopsphere_order_details` | `shopsphere_order_details_mobile` | `/account/orders/[id]` | `(account)` |
| Saved Addresses | `shopsphere_address_management` | `shopsphere_address_management_mobile` | `/account/addresses` | `(account)` |
| Account Settings | `shopsphere_account_settings` | `shopsphere_account_settings_mobile` | `/account/settings` | `(account)` |

### D. Legal Information (4 screens)
| Screen | Desktop Export Folder | Mobile Export Folder | Planned Next.js Route | Route Group |
| :--- | :--- | :--- | :--- | :--- |
| Terms of Service | `shopsphere_terms_of_service` | `shopsphere_terms_of_service_mobile` | `/legal/terms` | `(storefront)` |
| Privacy Policy | `shopsphere_privacy_policy` | `shopsphere_privacy_policy_mobile` | `/legal/privacy` | `(storefront)` |

### E. Admin Management Suite (21 screens)
| Screen | Desktop Export Folder | Mobile Export Folder | Planned Next.js Route | Route Group |
| :--- | :--- | :--- | :--- | :--- |
| Admin Overview (Shared Responsive) | `shopsphere_admin_overview` | *(shared responsive)* | `/admin` | `(admin)` |
| Product Management | `admin_product_management` | `admin_product_management_mobile` | `/admin/products` | `(admin)` |
| Add / Edit Product | `admin_add_edit_product` | `admin_add_edit_product_mobile` | `/admin/products/new` | `(admin)` |
| Category Management | `admin_category_management` | `admin_category_management_mobile` | `/admin/categories` | `(admin)` |
| Order Management | `admin_order_management` | `admin_order_management_mobile` | `/admin/orders` | `(admin)` |
| Admin Order Details | `admin_order_details` | `admin_order_details_mobile` | `/admin/orders/[id]` | `(admin)` |
| Customer Management | `admin_customer_management` | `admin_customer_management_mobile` | `/admin/customers` | `(admin)` |
| Inventory & Stock | `admin_inventory_management` | `admin_inventory_management_mobile` | `/admin/inventory` | `(admin)` |
| Analytics & Reports | `admin_analytics` | `admin_analytics_mobile` | `/admin/analytics` | `(admin)` |
| Store Settings | `admin_settings` | `admin_settings_mobile` | `/admin/settings` | `(admin)` |
| Admin Profile | `admin_profile` | `admin_profile_mobile` | `/admin/profile` | `(admin)` |

## 2. Canonical Assets (`assets/images/` & `frontend/public/images/`)

All 16 exported Stitch images are stored as PNGs (1200×896 typical) — note that the handoff markdown lists `.jpg` extensions while the Stitch export provides `.png` files.

| File | Description / Alt Text | Size | Source in Stitch Export |
| :--- | :--- | :---: | :--- |
| `hero_lifestyle.png` | Matte black studio headphones beside sleek laptop on travertine | ~1,380 KB | `shopsphere_homepage/images/image_1.png` |
| `promo_bags.png` | Luxury matte black and champagne gold seasonal shopping bags | ~1,175 KB | `shopsphere_homepage/images/image_12.png` |
| `cat_electronics.png` | Minimalist aluminum ultrabook laptop | ~868 KB | `shopsphere_homepage/images/image_2.png` |
| `cat_fashion.png` | Black leather and knit designer sneaker | ~878 KB | `shopsphere_homepage/images/image_3.png` |
| `cat_home.png` | Modern charcoal upholstered accent armchair | ~920 KB | `shopsphere_homepage/images/image_4.png` |
| `cat_beauty.png` | Luxury lipstick and amber glass skincare serum | ~881 KB | `shopsphere_homepage/images/image_5.png` |
| `cat_sports.png` | Classic textured leather basketball | ~927 KB | `shopsphere_homepage/images/image_6.png` |
| `cat_accessories.png` | Structured cognac leather tote handbag | ~997 KB | `shopsphere_homepage/images/image_7.png` |
| `prod_earbuds.png` | Studio AirBuds Pro 2 wireless earbuds | ~871 KB | `shopsphere_homepage/images/image_8.png` |
| `prod_watch.png` | Apex Chrono Watch 7 smartwatch | ~826 KB | `shopsphere_homepage/images/image_9.png` |
| `prod_sneaker.png` | Court Classic Leather '07 white sneaker | ~932 KB | `shopsphere_homepage/images/image_10.png` |
| `prod_console.png` | NextGen Pro Console Slim gaming system | ~874 KB | `shopsphere_homepage/images/image_11.png` |
| `prod_phone.png` | Titanium Flagship 16 smartphone | ~964 KB | `shopsphere_homepage/images/image_13.png` |
| `prod_tv.png` | Cinema OLED Evo 55 inch television | ~1,010 KB | `shopsphere_homepage/images/image_14.png` |
| `prod_backpack.png` | Nomad Commuter Backpack in matte black | ~778 KB | `shopsphere_homepage/images/image_15.png` |
| `prod_headphones.png` | Acoustic Studio XM5 over-ear headphones | ~790 KB | `shopsphere_product_details/images/image_1.png` (and base64 on homepage) |

## 3. Export Gaps & Notes

1. **Missing sticker-sheet component files:** `shopsphere_design_system.md` references `components/{badge,button,card,searchbar,typography}.html`, which were not included in the Stitch ZIP export. Component styling is preserved in each screen's `code.html`.
2. **Missing standalone `tailwind.config.js`:** Referenced in the handoff doc as `/workspace/tailwind.config.js`; the exact config was extracted from `<script id="tailwind-config">` in `code.html` and saved to `docs/stitch-tailwind.config.reference.js`.
3. **File extensions:** Handoff doc lists `.jpg` filenames under `/workspace/images/`; the ZIP export supplies `.png` files inside individual screen folders.
4. **Icon font vs. Lucide React:** Stitch prototypes load `Material Symbols Outlined` via Google Fonts; the Next.js production stack standardizes on `lucide-react`.
5. **Re-encoded duplicate image hashes:** Two screen folders contain byte-level variants of identical 1200×896 assets (`shopsphere_admin_overview/images/image_1.png` differs by 1 byte from `prod_backpack.png`; `admin_product_management/images/image_2.png` matches `prod_sneaker.png` dimensions and byte length). One base64 image in `admin_category_management` (`868 KB`) corresponds to the Electronics laptop tile.
