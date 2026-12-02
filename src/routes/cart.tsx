import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/PageHeader";
import { CartLineItem } from "@/components/layout/CartLineItem";
import { FreeShippingBar } from "@/components/layout/FreeShippingBar";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/pricing";
import { seo } from "@/lib/seo";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/cart")({
  head: () => seo({ title: "Your Cart", description: "Review your Tiniqo cart." }),
  component: CartPage,
});

function CartPage() {
  const { cartLines, cartSubtotal, checkoutUrl, cartBusy } = useStore();
  return (
    <>
      <PageHeader title="Your cart" crumbs={[{ label: "Cart" }]} />
      <div className="container-page max-w-3xl space-y-4 py-8">
        {cartLines.length === 0 ? <p className="text-muted-foreground">Your cart is empty.</p> : (
          <>
            <FreeShippingBar subtotal={cartSubtotal} />
            <ul className="divide-y divide-border">{cartLines.map((l) => <CartLineItem key={l.lineId} line={l} />)}</ul>
            <div className="flex items-center justify-between font-bold"><span>Subtotal</span><span>{formatPrice(cartSubtotal)}</span></div>
            <p className="text-sm text-muted-foreground">Secure checkout · Shipping and taxes calculated by Shopify.</p>
            <Button variant="cta" size="lg" className="w-full" disabled={cartBusy || !checkoutUrl} onClick={() => { if (checkoutUrl) window.open(checkoutUrl, "_blank"); }}>Checkout</Button>
          </>
        )}
      </div>
    </>
  );
}
