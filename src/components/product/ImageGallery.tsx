import { useState, type MouseEvent } from "react";

import { ProductImageTile } from "@/components/common/ProductImage";
import { Button } from "@/components/ui/button";
import type { ProductImage } from "@/data/types";
import { cn } from "@/lib/utils";

export function ImageGallery({ images, alt }: { images: ProductImage[]; alt: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const current = images[active] ?? images[0];

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <ul
        className="no-scrollbar flex gap-2 overflow-x-auto md:w-20 md:flex-col"
        aria-label="Product images"
      >
        {images.map((key, i) => (
          <li key={`${key.url}-${i}`} className="shrink-0">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "block size-16 overflow-hidden rounded-lg border-2 p-0 md:size-20",
                i === active
                  ? "border-sage-deep"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <ProductImageTile
                image={key}
                title={alt}
                width={160}
                height={200}
                className="size-full"
              />
            </Button>
          </li>
        ))}
      </ul>
      <div
        className="relative aspect-[4/5] flex-1 cursor-zoom-in overflow-hidden rounded-2xl border border-border bg-secondary"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <div
          className="size-full transition-transform duration-200"
          style={
            zoom && current
              ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
              : undefined
          }
        >
          <ProductImageTile
            image={current}
            title={alt}
            width={1024}
            height={1280}
            className="size-full"
          />
        </div>
      </div>
    </div>
  );
}
