import { colourHex } from "@/lib/colours";
import type { Product } from "@/data/types";

export type SortKey = "featured" | "best-selling" | "price-asc" | "price-desc" | "newest";

export const sortOptions: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "best-selling", label: "Best selling" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
];

export interface Filters {
  inStockOnly: boolean;
  sizes: string[];
  priceMin: number;
  priceMax: number;
  colours: string[];
}

export const emptyFilters = (priceMax = 5000): Filters => ({
  inStockOnly: false,
  sizes: [],
  priceMin: 0,
  priceMax,
  colours: [],
});

export function filterProducts(list: Product[], f: Filters): Product[] {
  return list.filter((p) => {
    if (f.inStockOnly && !p.sizes.some((s) => s.inStock)) return false;
    if (f.sizes.length && !p.sizes.some((s) => f.sizes.includes(s.label) && (!f.inStockOnly || s.inStock))) return false;
    if (p.price < f.priceMin || p.price > f.priceMax) return false;
    if (f.colours.length && !p.colours.some((c) => f.colours.includes(c))) return false;
    return true;
  });
}

export function sortProducts(list: Product[], key: SortKey): Product[] {
  const arr = [...list];
  switch (key) {
    case "best-selling":
      return arr.sort(
        (a, b) =>
          Number(b.badges.includes("bestseller")) - Number(a.badges.includes("bestseller")) ||
          b.createdAt.localeCompare(a.createdAt),
      );
    case "price-asc":
      return arr.sort((a, b) => a.price - b.price);
    case "price-desc":
      return arr.sort((a, b) => b.price - a.price);
    case "newest":
      return arr.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    default:
      return arr.sort(
        (a, b) =>
          Number(b.badges.includes("bestseller")) - Number(a.badges.includes("bestseller")) ||
          Number(b.badges.includes("new")) - Number(a.badges.includes("new")) ||
          a.title.localeCompare(b.title),
      );
  }
}

export function paginate<T>(list: T[], page: number, perPage: number) {
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  return { items: list.slice((current - 1) * perPage, current * perPage), totalPages, page: current };
}

/** Facet values present in a product list, used to build the filter panel. */
export function facetsFor(list: Product[]) {
  const sizes = [...new Set(list.flatMap((p) => p.sizes.map((s) => s.label)))];
  const colours = [...new Set(list.flatMap((p) => p.colours))].map((name) => ({ name, hex: colourHex(name) }));
  const maxPrice = Math.max(0, ...list.map((p) => p.price));
  return { sizes, colours, maxPrice };
}

export function searchProducts(list: Product[], query: string): Product[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return list.filter((p) => {
    const hay = [p.title, p.category, p.productType, p.colour, p.colours.join(" "), p.tags.join(" "), p.shortDescription]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}
