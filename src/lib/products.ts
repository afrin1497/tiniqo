import { queryOptions } from "@tanstack/react-query";

import {
  fetchCollection,
  fetchProductByHandle,
  fetchProducts,
  type CollectionWithProducts,
} from "@/lib/shopify";
import type { Product } from "@/data/types";

const STALE = 60_000;

/** The whole live Shopify catalog — used for search, derived collections and related items. */
export const catalogQueryOptions = queryOptions({
  queryKey: ["shopify", "catalog"],
  queryFn: () => fetchProducts(250),
  staleTime: STALE,
});

export const collectionQueryOptions = (handle: string) =>
  queryOptions<CollectionWithProducts | null>({
    queryKey: ["shopify", "collection", handle],
    queryFn: () => fetchCollection(handle),
    staleTime: STALE,
  });

export const productQueryOptions = (handle: string) =>
  queryOptions<Product | null>({
    queryKey: ["shopify", "product", handle],
    queryFn: () => fetchProductByHandle(handle),
    staleTime: STALE,
  });

/** The four Shopify collections the storefront surfaces, fetched in parallel. */
export const homeCollectionsQueryOptions = queryOptions({
  queryKey: ["shopify", "home-collections"],
  queryFn: async () => {
    const handles = ["girls", "boys", "new-arrivals", "best-sellers"] as const;
    const results = await Promise.all(handles.map((h) => fetchCollection(h)));
    return Object.fromEntries(handles.map((h, i) => [h, results[i] ?? null])) as Record<
      (typeof handles)[number],
      CollectionWithProducts | null
    >;
  },
  staleTime: STALE,
});

export const categoryQueryOptions = (gender: string) =>
  queryOptions({
    queryKey: ["shopify", "category", gender],
    queryFn: async () =>
      gender === "boys" || gender === "girls"
        ? ((await fetchCollection(gender))?.products ?? [])
        : (await fetchProducts()).filter((p) => p.gender === gender),
    staleTime: STALE,
  });

export const collectionProductsQueryOptions = (slug: string, handle?: string) =>
  queryOptions({
    queryKey: ["shopify", "collection-products", slug],
    queryFn: async () => {
      if (handle) return (await fetchCollection(handle))?.products ?? [];
      const group = /^(boys|girls)-(new-arrivals|best-sellers)$/.exec(slug);
      if (group?.[1] && group[2]) {
        const [gender, collection] = await Promise.all([
          fetchCollection(group[1]),
          fetchCollection(group[2]),
        ]);
        const ids = new Set(gender?.products.map((p) => p.id));
        return (collection?.products ?? []).filter((p) => ids.has(p.id));
      }
      return fetchProducts();
    },
    staleTime: STALE,
  });
