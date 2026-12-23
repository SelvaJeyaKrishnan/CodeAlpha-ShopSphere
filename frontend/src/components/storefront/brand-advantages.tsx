import { Headphones, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { BRAND_ADVANTAGES, type BrandAdvantage } from "@/data/homepage";

const ICONS: Record<BrandAdvantage["icon"], typeof ShieldCheck> = {
  shield: ShieldCheck,
  truck: Truck,
  refresh: RefreshCw,
  headphones: Headphones,
};

export function BrandAdvantages() {
  return (
    <section
      aria-label="ShopSphere Guarantees"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      {BRAND_ADVANTAGES.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <div
            key={item.id}
            className="space-y-1.5 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest p-3.5 lg:flex lg:items-start lg:gap-3.5 lg:space-y-0 lg:p-5"
          >
            <Icon
              className="h-5 w-5 shrink-0 text-electric-blue lg:mt-0.5 lg:h-6 lg:w-6"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-label-lg font-semibold text-deep-charcoal">
                {item.title}
              </h3>
              <p className="text-body-sm text-light-on-surface-variant">
                {item.description}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
