import { PincodeCheck } from "@/components/product/PincodeCheck";
import { PaymentMethods } from "@/components/checkout/PaymentMethods";
import { CheckoutError } from "@/components/checkout/CheckoutError";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { MessageCircle, PackageCheck, RefreshCw, Ruler, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions, productQueryOptions } from "@/lib/products";
import { SectionHeading } from "@/components/common/SectionHeading";
import { ImageGallery } from "@/components/product/ImageGallery";
import { PriceTag } from "@/components/product/PriceTag";
import { ProductRow } from "@/components/product/ProductRow";
import { SizeChartDialog } from "@/components/product/SizeChartDialog";
import { SizeSelector } from "@/components/product/SizeSelector";
import { WishlistButton } from "@/components/product/WishlistButton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { relatedProductsOf, type Product } from "@/data";
import { genders } from "@/data/taxonomy";
import { formatPrice } from "@/lib/pricing";
import { seo } from "@/lib/seo";
import { useStore } from "@/lib/store";
import { productWhatsappMessage, whatsappLink } from "@/lib/whatsapp";

export const Route = createFileRoute("/products/$slug")({
  loader: async ({ params, context }) => {
    const p = await context.queryClient.ensureQueryData(productQueryOptions(params.slug));
    if (!p) throw notFound();
    await context.queryClient.ensureQueryData(catalogQueryOptions);
    return { title: p.title, description: p.shortDescription, image: p.images[0]?.url };
  },
  head: ({ loaderData }) =>
    seo({
      title: loaderData?.title ?? "Product",
      description: loaderData?.description ?? "Tiniqo kidswear.",
      ...(loaderData?.image ? { image: loaderData.image } : {}),
    }),
  component: ProductPage,
});

const productFaqs = [
  {
    q: "How do I choose a size?",
    a: "Check the size chart and your child’s measurements before ordering.",
  },
  {
    q: "Can I exchange the size?",
    a: `Absolutely. Free size exchange within ${siteConfig.exchangeWindowDays} days of delivery, tags intact.`,
  },
  { q: "When will it ship?", a: "It's ready stock, so it ships within 1–3 working days." },
];

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: original } = useSuspenseQuery(productQueryOptions(slug));
  const { data: catalog } = useSuspenseQuery(catalogQueryOptions);
  if (!original) throw notFound();
  return <ProductDetail key={original.id} original={original} catalog={catalog} />;
}
function ProductDetail({ original, catalog }: { original: Product; catalog: Product[] }) {
  const [colour, setColour] = useState(original.colour);
  const product = {
    ...original,
    sizes: original.sizes.map(
      (size) =>
        original.variants.find(
          (v) => v.label === size.label && (!colour || v.colour === colour),
        ) ?? { ...size, inStock: false },
    ),
  };
  const {
    addToCart,
    trackViewed,
    recentlyViewed,
    hydrated,
    cartBusy,
    checkoutBusy,
    checkoutError,
    checkoutAttempted,
    beginCheckout,
    retryCheckout,
    reportCheckoutFailure,
  } = useStore();
  const sizeRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<string | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    setSize(null);
    setErr(false);
    trackViewed(product.id);
  }, [product.id, trackViewed]);

  const recent = hydrated
    ? recentlyViewed
        .filter((id) => id !== product.id)
        .map((id) => catalog.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
    : [];
  const gender = genders.find((g) => g.slug === product.gender);

  const add = async (buyNow = false) => {
    if (!size) {
      setErr(true);
      sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (buyNow) {
      await beginCheckout(product, size);
    } else {
      await addToCart(product, size);
    }
  };
  const selected = product.sizes.find((s) => s.label === size);
  const chart = product.productType.toLowerCase().includes("dress") ? "frock" : "shirt";

  return (
    <>
      <div className="container-page grid gap-8 py-8 md:grid-cols-2 lg:gap-12">
        <ImageGallery images={product.images} alt={product.title} />
        <div className="space-y-5">
          <Breadcrumbs
            items={[
              ...(gender ? [{ label: gender.label, to: `/${gender.slug}` as const }] : []),
              { label: product.title },
            ]}
          />
          <div>
            <h1 className="text-3xl font-extrabold">{product.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Design code: {selected?.sku || ""}</p>
          </div>
          <div>
            <PriceTag
              price={selected?.price ?? product.price}
              compareAtPrice={selected ? selected.compareAtPrice : product.compareAtPrice}
              size="lg"
            />
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>
          </div>
          {product.colours.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Colour: {colour}</p>
              {product.colours.length > 1 && (
                <select
                  aria-label="Colour"
                  className="h-10 rounded-md border border-border bg-card px-3"
                  value={colour}
                  onChange={(e) => {
                    setColour(e.target.value);
                    setSize(null);
                  }}
                >
                  {product.colours.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div ref={sizeRef} className="scroll-mt-28 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Size</span>
              <div className="flex items-center gap-3">
                <Link
                  to="/size-chart"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-sage-deep hover:underline"
                >
                  <Ruler className="size-4" aria-hidden />
                  Find my size
                </Link>
                <SizeChartDialog chart={chart} />
              </div>
            </div>
            <SizeSelector
              sizes={product.sizes}
              value={size}
              onChange={(s) => {
                setSize(s);
                setErr(false);
              }}
              error={err}
            />
            {err && (
              <p role="alert" className="text-sm text-destructive">
                Please choose a size.
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="cta"
              size="lg"
              className="flex-1"
              disabled={cartBusy || checkoutBusy || !product.sizes.some((s) => s.inStock)}
              onClick={() => void add()}
            >
              Add to cart
            </Button>
            <WishlistButton product={product} withLabel />
          </div>
          <PaymentMethods />
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            disabled={cartBusy || checkoutBusy || !product.sizes.some((s) => s.inStock)}
            onClick={() => void add(true)}
          >
            {checkoutBusy ? "Opening checkout…" : "Buy now"}
          </Button>
          <CheckoutError
            error={checkoutError}
            busy={checkoutBusy}
            onRetry={() => void retryCheckout()}
            attempted={checkoutAttempted}
            onReportFailure={reportCheckoutFailure}
          />
          <a
            href={whatsappLink(
              productWhatsappMessage(product.title, selected?.sku || "", size ?? undefined),
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-sage-deep hover:underline"
          >
            <MessageCircle className="size-4" aria-hidden /> Ask on WhatsApp
          </a>

          <ul className="grid grid-cols-3 gap-2 rounded-xl bg-sage-soft p-4 text-center text-xs font-semibold text-sage-deep">
            <li>
              <PackageCheck className="mx-auto mb-1.5 size-5" aria-hidden />
              Ready stock
            </li>
            <li>
              <RefreshCw className="mx-auto mb-1.5 size-5" aria-hidden />
              Free size exchange
            </li>
            <li>
              <Truck className="mx-auto mb-1.5 size-5" aria-hidden />
              Ships in 1–3 days
            </li>
          </ul>

          <PincodeCheck />

          <Accordion
            type="multiple"
            defaultValue={["details"]}
            className="rounded-xl border border-border bg-card px-4"
          >
            <AccordionItem value="details">
              <AccordionTrigger className="font-heading font-bold hover:no-underline">
                Details
              </AccordionTrigger>
              <AccordionContent>
                <div
                  className="prose-tiniqo"
                  dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
                />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="delivery">
              <AccordionTrigger className="font-heading font-bold hover:no-underline">
                Delivery &amp; exchange
              </AccordionTrigger>
              <AccordionContent className="space-y-2 text-muted-foreground">
                <p>
                  Ready stock ships in 1–3 working days; delivery takes 2–7 days depending on your
                  pincode.
                </p>
                <p>
                  Free shipping above {formatPrice(siteConfig.freeShippingThreshold)}, otherwise{" "}
                  {formatPrice(siteConfig.flatShippingFee)}. Express delivery{" "}
                  {formatPrice(siteConfig.expressShippingFee)}.
                </p>
                <p>
                  Free size exchange within {siteConfig.exchangeWindowDays} days of delivery —
                  unworn, unwashed, tags intact.{" "}
                  <Link
                    to="/exchange-return"
                    className="font-semibold text-sage-deep hover:underline"
                  >
                    Read the policy
                  </Link>
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="faqs" className="border-b-0">
              <AccordionTrigger className="font-heading font-bold hover:no-underline">
                FAQs
              </AccordionTrigger>
              <AccordionContent>
                <dl className="space-y-3">
                  {productFaqs.map((f) => (
                    <div key={f.q}>
                      <dt className="font-semibold">{f.q}</dt>
                      <dd className="text-muted-foreground">{f.a}</dd>
                    </div>
                  ))}
                </dl>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <section id="reviews" className="container-page py-8 md:py-12" aria-label="Customer reviews">
        <SectionHeading title="Customer reviews" />
        <p className="text-muted-foreground">No reviews yet.</p>
      </section>

      <ProductRow title="You may also like" products={relatedProductsOf(product, catalog)} />
      <ProductRow title="Recently viewed" products={recent} />

      <div className="h-20 md:hidden" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-lift backdrop-blur md:hidden">
        <div className="container-page flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">
              {size ? `Size ${size}` : "Select a size"}
            </p>
            <p className="font-extrabold">{formatPrice(product.price)}</p>
          </div>
          <Button
            variant="cta"
            disabled={cartBusy || checkoutBusy || !product.sizes.some((s) => s.inStock)}
            onClick={() => void add()}
          >
            Add to cart
          </Button>
        </div>
      </div>
    </>
  );
}
