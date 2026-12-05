import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { CartLineItem } from "@/components/layout/CartLineItem";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/pricing";
import { seo } from "@/lib/seo";
import { useStore } from "@/lib/store";
import { CheckoutError } from "@/components/checkout/CheckoutError";
export const Route = createFileRoute("/checkout")({
  head: () =>
    seo({
      title: "Secure Checkout",
      description: "Complete your Tiniqo order securely with Shopify.",
    }),
  component: CheckoutPage,
});
function CheckoutPage() {
  const {
    cartLines,
    cartSubtotal,
    cartBusy,
    hydrated,
    checkoutBusy,
    checkoutError,
    checkoutAttempted,
    beginCheckout,
    retryCheckout,
    reportCheckoutFailure,
  } = useStore();
  return (
    <>
      <PageHeader
        title="Checkout"
        crumbs={[{ label: "Cart", to: "/cart" }, { label: "Checkout" }]}
      />
      <div className="container-page max-w-3xl space-y-6 py-10">
        {!hydrated ? (
          <p role="status">Loading your cart…</p>
        ) : cartLines.length === 0 ? (
          <>
            <p>Your cart is empty.</p>
            <Button asChild variant="cta">
              <Link to="/collections/$slug" params={{ slug: "new-arrivals" }}>
                Shop new arrivals
              </Link>
            </Button>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="size-4 text-sage-deep" />
              Secure checkout
            </p>
            <ul className="divide-y divide-border">
              {cartLines.map((line) => (
                <CartLineItem key={line.lineId} line={line} />
              ))}
            </ul>
            <div className="flex justify-between font-bold">
              <span>Subtotal</span>
              <span>{formatPrice(cartSubtotal)}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Delivery, discounts and payment methods are available at Shopify checkout.
            </p>
            <Button
              variant="cta"
              size="lg"
              className="w-full"
              disabled={cartBusy || checkoutBusy}
              onClick={() => void beginCheckout()}
            >
              {checkoutBusy ? "Opening checkout…" : "Continue to secure checkout"}
            </Button>
          </>
        )}
        <CheckoutError
          error={checkoutError}
          busy={checkoutBusy}
          onRetry={() => void retryCheckout()}
          attempted={checkoutAttempted}
          onReportFailure={reportCheckoutFailure}
        />
      </div>
    </>
  );
}
