import { createFileRoute, Link } from "@tanstack/react-router";
import { PackageSearch } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/order-success")({
  validateSearch: (s: Record<string, unknown>): { order?: string } =>
    typeof s["order"] === "string" ? { order: s["order"] } : {},
  head: () =>
    seo({
      title: "Order Details",
      description: "Find your Tiniqo order confirmation from Shopify.",
    }),
  component: OrderSuccess,
});
function OrderSuccess() {
  return (
    <>
      <PageHeader title="Order details" crumbs={[{ label: "Order details" }]} />
      <div className="container-page max-w-3xl space-y-6 py-10 md:py-14">
        <EmptyState
          icon={PackageSearch}
          title="Your order details"
          text="Shopify confirms your order after checkout. Check your confirmation email for your order details and secure tracking link."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="cta">
                <Link to="/">Continue shopping</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/track-order">Track your order</Link>
              </Button>
            </div>
          }
        />
      </div>
    </>
  );
}
