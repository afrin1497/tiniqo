import { Link } from "@tanstack/react-router";

import { ProductImageTile } from "@/components/common/ProductImage";

import type { Product } from "@/data/types";
import { cn } from "@/lib/utils";
import { PriceTag } from "./PriceTag";
import { ProductBadges } from "./ProductBadges";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product, className, priority = false }: { product: Product; className?: string; priority?: boolean }) {
  const [first, second] = product.images;
  const sizeRange = product.sizes.map((s) => s.label).join(" · ");
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden rounded-xl border border-border bg-secondary">
        <Link
          to="/products/$slug"
          params={{ slug: product.slug }}
          className="block aspect-[4/5]"
          aria-label={product.title}
        >
          <ProductImageTile image={first} title={product.title} priority={priority} width={1024} height={1280}
            className={cn("absolute inset-0 size-full transition-opacity duration-500", second && "group-hover:opacity-0")} />
          {second && <ProductImageTile image={second} title={product.title} className="absolute inset-0 size-full opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        </Link>
        <ProductBadges product={product} className="absolute left-2.5 top-2.5" />
        <WishlistButton product={product} className="absolute right-2.5 top-2.5" />
      </div>
      <div className="mt-3 flex flex-1 flex-col gap-1 px-0.5">
        <p className="text-xs text-muted-foreground">{product.category} · {sizeRange}</p>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug md:text-[15px]">
          <Link to="/products/$slug" params={{ slug: product.slug }} className="hover:text-sage-deep">
            {product.title}
          </Link>
        </h3>
        {product.colour && <p className="text-xs text-muted-foreground">{product.colour}</p>}
        <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} className="mt-1" />
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      <div className="aspect-[4/5] animate-pulse rounded-xl bg-sage-soft" />
      <div className="h-3 w-1/2 animate-pulse rounded bg-sage-soft" />
      <div className="h-4 w-4/5 animate-pulse rounded bg-sage-soft" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-sage-soft" />
    </div>
  );
}
