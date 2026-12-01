import { queryOptions } from "@tanstack/react-query";

import { fetchCollection, fetchProductByHandle, fetchProducts, type CollectionWithProducts } from "@/lib/shopify";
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
    return Object.fromEntries(handles.map((h, i) => [h, results[i] ?? null])) as Record<(typeof handles)[number], CollectionWithProducts | null>;
  },
  staleTime: STALE,
});
