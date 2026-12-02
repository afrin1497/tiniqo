import { Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ProductImageTile } from "@/components/common/ProductImage";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/pricing";
import { useStore, type CartLine } from "@/lib/store";
export function CartLineItem({ line, onNavigate }: { line: CartLine; onNavigate?: () => void }) {
  const { updateQty, removeFromCart, cartBusy } = useStore();
  return (
    <li className="flex gap-3 py-4">
      <Link
        to="/products/$slug"
        params={{ slug: line.handle }}
        onClick={onNavigate}
        className="shrink-0"
      >
        <ProductImageTile
          image={line.image ? { url: line.image, altText: line.imageAlt } : undefined}
          title={line.title}
          className="h-[110px] w-[88px] rounded-lg border border-border"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to="/products/$slug"
          params={{ slug: line.handle }}
          onClick={onNavigate}
          className="line-clamp-2 text-sm font-semibold hover:text-sage-deep"
        >
          {line.title}
        </Link>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Size {line.size} · {line.colour}
        </p>
        <div className="mt-auto flex items-center justify-between gap-1 pt-2">
          <div className="flex items-center rounded-full border border-border bg-card">
            <Button
              variant="ghost"
              size="icon"
              disabled={cartBusy}
              onClick={() => updateQty(line.lineId, line.qty - 1)}
              aria-label={`Decrease quantity of ${line.title}`}
              className="size-8"
            >
              <Minus className="size-3.5" />
            </Button>
            <span className="w-7 text-center text-sm font-semibold" aria-live="polite">
              {line.qty}
            </span>
            <Button
              variant="ghost"
              size="icon"
              disabled={cartBusy}
              onClick={() => updateQty(line.lineId, line.qty + 1)}
              aria-label={`Increase quantity of ${line.title}`}
              className="size-8"
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{formatPrice(line.lineTotal)}</span>
            <Button
              variant="ghost"
              size="icon"
              disabled={cartBusy}
              onClick={() => removeFromCart(line.lineId)}
              aria-label={`Remove ${line.title}`}
              className="size-8"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}
