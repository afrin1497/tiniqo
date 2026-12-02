/**
 * Collection definitions.
 *
 * Four collections are real Shopify collections (their handle is passed straight
 * to the Storefront API). Every other slug is a filter over the same live
 * Shopify catalog — tags, product type, price and size labels — so no product
 * data is invented anywhere.
 */
import type { AppHref } from "@/components/common/AppLink";
import type { Product } from "@/data/types";

/** Real Shopify collection handles. */
export const SHOPIFY_COLLECTION_HANDLES = [
  "boys",
  "girls",
  "new-arrivals",
  "best-sellers",
] as const;
export type ShopifyCollectionHandle = (typeof SHOPIFY_COLLECTION_HANDLES)[number];

export interface CollectionDef {
  slug: string;
  title: string;
  description: string;
  crumbs: { label: string; to?: AppHref }[];
  /** Set when this slug is a real Shopify collection. */
  shopifyHandle?: string;
  /** Set when this slug filters the live Shopify catalog. */
  match?: (p: Product) => boolean;
}

/* ------------------------------------------------------------------ *
 * Size-label helpers — "2-3Y", "4-5Y", "0-3M" …
 * ------------------------------------------------------------------ */

/** Returns the age range a size label covers, in months. */
export function sizeMonths(label: string): { min: number; max: number } | null {
  const nums = label.match(/\d+/g);
  if (!nums?.length) return null;
  const unit =
    label.toLowerCase().includes("m") && !label.toLowerCase().includes("y") ? "month" : "year";
  const scale = unit === "month" ? 1 : 12;
  const values = nums.map((n) => Number.parseInt(n, 10) * scale);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, max: max === min ? min + 12 : max };
}

function overlapsBand(label: string, band: { min: number; max: number }): boolean {
  const range = sizeMonths(label);
  if (!range) return false;
  return range.min < band.max && range.max > band.min;
}

/* ------------------------------------------------------------------ *
 * Taxonomy used by derived collections
 * ------------------------------------------------------------------ */

const GENDER_SLUGS = ["girls", "boys", "baby"] as const;
type GenderSlug = (typeof GENDER_SLUGS)[number];

const GENDER_LABEL: Record<GenderSlug, string> = { girls: "Girls", boys: "Boys", baby: "Baby" };

const STYLE_TAGS: Record<string, string[]> = {
  ethnic: ["ethnic", "lehenga", "kurta"],
  party: ["party", "wedding", "birthday"],
  casual: ["casual", "everyday", "play"],
  trendy: ["trendy", "co-ord", "co-ord-set"],
};

const AGE_BANDS = [
  { slug: "0-12m", label: "0-12 months", min: 0, max: 12 },
  { slug: "1-2y", label: "1-2 yrs", min: 12, max: 36 },
  { slug: "3-4y", label: "3-4 yrs", min: 36, max: 60 },
  { slug: "5-6y", label: "5-6 yrs", min: 60, max: 84 },
  { slug: "7-8y", label: "7-8 yrs", min: 84, max: 108 },
  { slug: "9-10y", label: "9-10 yrs", min: 108, max: 132 },
  { slug: "11-13y", label: "11-13 yrs", min: 132, max: 168 },
];

const BUDGETS = [
  { slug: "under-500", label: "Under ₹500", min: 0, max: 499 },
  { slug: "500-999", label: "₹500 – ₹999", min: 500, max: 999 },
  { slug: "1000-1999", label: "₹1000 – ₹1999", min: 1000, max: 1999 },
  { slug: "2000-plus", label: "₹2000+", min: 2000, max: Number.POSITIVE_INFINITY },
];

const OCCASIONS = [
  { slug: "birthday", label: "Birthday" },
  { slug: "wedding", label: "Wedding" },
  { slug: "festival", label: "Festival" },
  { slug: "newborn", label: "Newborn" },
  { slug: "everyday", label: "Everyday" },
];

const GARMENT_TYPES: Record<string, { label: string; words: string[] }> = {
  "type-frock": { label: "Frocks & Dresses", words: ["frock", "dress"] },
  "type-set": { label: "Co-ords & Sets", words: ["set", "co-ord"] },
  "type-shirt": { label: "Shirts", words: ["shirt"] },
  "type-romper": { label: "Rompers", words: ["romper", "jhabla"] },
  "type-top": { label: "Tops & Tees", words: ["top", "tee"] },
  "type-short": { label: "Shorts", words: ["short"] },
};

/* ------------------------------------------------------------------ *
 * Matching helpers
 * ------------------------------------------------------------------ */

const hasTag = (p: Product, words: string[]) =>
  words.some(
    (w) => p.tags.some((t) => t.toLowerCase() === w) || p.productType.toLowerCase().includes(w),
  );

const isGender = (p: Product, g: GenderSlug) => p.gender === g;
const onOffer = (p: Product) => p.compareAtPrice !== null && p.compareAtPrice > p.price;

/* ------------------------------------------------------------------ *
 * Resolver
 * ------------------------------------------------------------------ */

/**
 * Resolves collection slugs such as:
 *   boys, girls, new-arrivals, best-sellers          (real Shopify collections)
 *   all, sale
 *   boys-new-arrivals, girls-sale, baby-all
 *   age-3-4y, boys-age-5-6y
 *   under-500, girls-1000-1999
 *   occasion-wedding, type-frock, boys-ethnic
 */
export function resolveCollection(slug: string): CollectionDef | null {
  // Real Shopify collections win.
  if ((SHOPIFY_COLLECTION_HANDLES as readonly string[]).includes(slug)) {
    const title =
      slug === "new-arrivals"
        ? "New Arrivals"
        : slug === "best-sellers"
          ? "Best Sellers"
          : (GENDER_LABEL[slug as GenderSlug] ?? slug);
    return {
      slug,
      title,
      description: collectionBlurb(slug),
      crumbs: [{ label: title }],
      shopifyHandle: slug,
    };
  }

  const parts = slug.split("-");
  const gender = GENDER_SLUGS.includes(parts[0] as GenderSlug) ? (parts[0] as GenderSlug) : null;
  const rest = gender ? parts.slice(1).join("-") : slug;
  const gTitle = gender ? `${GENDER_LABEL[gender]} ` : "";
  const baseCrumbs: CollectionDef["crumbs"] = gender
    ? [{ label: GENDER_LABEL[gender], to: `/${gender}` as const }]
    : [];

  const make = (
    title: string,
    description: string,
    match: (p: Product) => boolean,
  ): CollectionDef => ({
    slug,
    title,
    description,
    crumbs: [...baseCrumbs, { label: title }],
    match: (p) => (gender ? isGender(p, gender) : true) && match(p),
  });

  if (gender && rest === "") {
    return make(
      `All ${GENDER_LABEL[gender]}`,
      `Every ${GENDER_LABEL[gender].toLowerCase()} style in one place.`,
      () => true,
    );
  }

  if (rest === "all")
    return make(`${gTitle}All Products`.trim(), "Browse the full Tiniqo collection.", () => true);
  if (rest === "sale")
    return make(`${gTitle}Sale`, "Much-loved styles at gentler prices, while sizes last.", onOffer);
  if (rest === "new-arrivals")
    return {
      ...make(
        `${gTitle}New Arrivals`,
        "Fresh styles just landed — ready stock, shipped in 1–3 days.",
        () => true,
      ),
      match: () => true,
    };
  if (rest === "best-sellers")
    return {
      ...make(`${gTitle}Best Sellers`, "Explore the Tiniqo best sellers collection.", () => true),
      match: () => true,
    };

  const styleWords = STYLE_TAGS[rest];
  if (styleWords)
    return make(
      `${gTitle}${rest[0]?.toUpperCase() ?? ""}${rest.slice(1)}`,
      `${GENDER_LABEL[gender ?? "girls"]} ${rest} outfits.`,
      (p) => hasTag(p, styleWords),
    );

  const band = AGE_BANDS.find((b) => `age-${b.slug}` === rest);
  if (band)
    return make(
      `${gTitle}Ages ${band.label}`,
      `Styles that fit ${band.label} — check the size chart for the perfect fit.`,
      (p) => p.sizes.some((s) => overlapsBand(s.label, band)),
    );

  const budget = BUDGETS.find((b) => b.slug === rest);
  if (budget)
    return make(
      `${gTitle}${budget.label}`,
      `Quality kidswear ${budget.label.toLowerCase()}.`,
      (p) => p.price >= budget.min && p.price <= budget.max,
    );

  const occasion = OCCASIONS.find((o) => `occasion-${o.slug}` === rest);
  if (occasion)
    return make(
      `${gTitle}${occasion.label} Outfits`,
      `${occasion.label} looks for little ones.`,
      (p) => hasTag(p, [occasion.slug]),
    );

  const garment = GARMENT_TYPES[rest];
  if (garment)
    return make(
      `${gTitle}${garment.label}`,
      `Shop ${garment.label.toLowerCase()} for every age and occasion.`,
      (p) => hasTag(p, garment.words),
    );

  return null;
}

export function collectionBlurb(handle: string): string {
  switch (handle) {
    case "boys":
      return "Every boys style in the Tiniqo store — shirts, tees, shorts and co-ords, ready to ship.";
    case "girls":
      return "Every girls style in the Tiniqo store — frocks, dresses, tops and co-ords, ready to ship.";
    case "new-arrivals":
      return "Fresh styles just landed — ready stock, shipped in 1–3 days.";
    case "best-sellers":
      return "The pieces parents re-order again and again.";
    default:
      return "Shop Tiniqo kidswear.";
  }
}
