import type { Product, ProductImage } from "@/data/types";
import { cn } from "@/lib/utils";

/**
 * Shows a Shopify product photo. When a product has no image yet, it renders a
 * sage-tinted tile carrying the product name — never a stand-in photo.
 */
export function ProductImageTile({
  image,
  title,
  className,
  imgClassName,
  width,
  height,
  priority = false,
  loading = "lazy",
}: {
  image: ProductImage | undefined;
  title: string;
  className?: string;
  imgClassName?: string;
  width?: number;
  height?: number;
  priority?: boolean;
  loading?: "lazy" | "eager";
}) {
  if (!image?.url) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-sage-soft p-3 text-center",
          className,
          imgClassName,
        )}
        aria-label={`${title} — photo coming soon`}
      >
        <span className="line-clamp-3 font-heading text-sm font-extrabold leading-tight text-sage-deep">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={image.url}
      alt={image.altText ?? title}
      width={width}
      height={height}
      loading={priority ? "eager" : loading}
      className={cn("object-cover", className, imgClassName)}
    />
  );
}

/** Convenience wrapper that picks a product's first photo. */
export function ProductPhoto({
  product,
  index = 0,
  className,
  imgClassName,
  width,
  height,
  priority = false,
}: {
  product: Product;
  index?: number;
  className?: string;
  imgClassName?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}) {
  return (
    <ProductImageTile
      image={product.images[index]}
      title={product.title}
      {...(className ? { className } : {})}
      {...(imgClassName ? { imgClassName } : {})}
      {...(width !== undefined ? { width } : {})}
      {...(height !== undefined ? { height } : {})}
      priority={priority}
    />
  );
}
