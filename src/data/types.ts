/**
 * Storefront view model. Every field is filled from the live Shopify store —
 * see `src/lib/shopify.ts` for the mapping.
 */
export type Gender = "girls" | "boys" | "baby";
export type Badge = "new" | "bestseller";

export interface ProductSize {
  /** Size option value straight from Shopify, e.g. "2-3Y". */
  label: string;
  /** False when every variant of this size is sold out — shown but disabled. */
  inStock: boolean;
  /** Shopify ProductVariant GID used for cart lines. */
  variantId: string;
  price: number;
  compareAtPrice: number | null;
  /** Colour option value for this variant. */
  colour: string;
  sku: string;
}

export interface ProductImage {
  url: string;
  /** Alt text as written in Shopify. */
  altText: string | null;
}

export interface Product {
  id: string;
  gid: string;
  /** Shopify handle — used in the product URL. */
  slug: string;
  title: string;
  /** Shopify description, HTML as stored. */
  descriptionHtml: string;
  shortDescription: string;
  /** Shopify product type, shown as the category line. */
  category: string;
  gender: Gender | null;
  /** Primary colour name from the Colour option. */
  colour: string;
  /** Every colour name this product is offered in. */
  colours: string[];
  sizes: ProductSize[];
  variants: ProductSize[];
  price: number;
  compareAtPrice: number | null;
  images: ProductImage[];
  tags: string[];
  productType: string;
  vendor: string;
  badges: Badge[];
  availableForSale: boolean;
  createdAt: string;
}

export type BlogBlock =
  { type: "p"; text: string } | { type: "h2"; text: string } | { type: "ul"; items: string[] };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  author: string;
  date: string;
  readMinutes: number;
  tags: string[];
  body: BlogBlock[];
}
