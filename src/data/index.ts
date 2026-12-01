import blogJson from "./blog.json";
import type { BlogPost, Product } from "./types";

/**
 * Product data is no longer stored here — it comes live from Shopify.
 * See `src/lib/shopify.ts`.
 */
export const blogPosts = blogJson as unknown as BlogPost[];

export function getPost(slug: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug);
}

/* ------------------------------------------------------------------ *
 * Helpers over whatever product list a page loaded from Shopify
 * ------------------------------------------------------------------ */

export function productByHandle(list: Product[], handle: string): Product | undefined {
  return list.find((p) => p.slug === handle);
}

/** Same gender / product type first, then the rest — used for "you may also like". */
export function relatedProductsOf(product: Product, list: Product[], limit = 8): Product[] {
  return list
    .filter((p) => p.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.productType === product.productType) - Number(a.productType === product.productType) ||
        Number(b.gender === product.gender) - Number(a.gender === product.gender) ||
        b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, limit);
}

export function newestFirst(list: Product[], limit = 8): Product[] {
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export * from "./types";
