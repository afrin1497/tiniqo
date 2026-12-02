import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { whatsappLink } from "@/lib/whatsapp";
export const Route = createFileRoute("/track-order")({
  head: () =>
    seo({
      title: "Track Order",
      description: "Find the secure tracking link for your Tiniqo Shopify order.",
    }),
  component: TrackOrderPage,
});
function TrackOrderPage() {
  return (
    <>
      <PageHeader
        title="Track Order"
        description="Follow your little parcel from our hands to yours."
        crumbs={[{ label: "Track Order" }]}
      />
      <main className="container-page max-w-4xl space-y-8 py-8">
        <section className="space-y-4 py-6">
          <Package className="size-10 text-sage-deep" />
          <h2 className="text-xl font-bold">Track your Shopify order</h2>
          <p className="text-muted-foreground">
            Open your order confirmation or shipping email and select “View your order” for your
            secure order status and tracking details.
          </p>
        </section>
        <section className="bg-sage-soft p-6">
          <h2 className="text-lg font-bold">Need a hand?</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <a
                href={whatsappLink("Hi! Please help me track my order.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4" />
                WhatsApp us
              </a>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/contact">Contact support</Link>
            </Button>
          </div>
        </section>
      </main>
    </>
  );
}
