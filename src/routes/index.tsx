import { createFileRoute, Link } from "@tanstack/react-router";

import { FaqList } from "@/components/common/FaqList";
import { AgePills, BudgetPills } from "@/components/common/Pills";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions, homeCollectionsQueryOptions } from "@/lib/products";
import { ProductImageTile } from "@/components/common/ProductImage";
import { SectionHeading } from "@/components/common/SectionHeading";
import { TrustStrip } from "@/components/common/TrustStrip";
import { NewsletterSection } from "@/components/common/Newsletter";
import { ProductRow } from "@/components/product/ProductRow";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { blogPosts } from "@/data";
import { homeFaqs } from "@/data/faqs";
import { garmentTiles, genders, occasions } from "@/data/taxonomy";
import { formatDate } from "@/lib/delivery";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [, collections] = await Promise.all([context.queryClient.ensureQueryData(catalogQueryOptions), context.queryClient.ensureQueryData(homeCollectionsQueryOptions)]);
    return { image: collections["new-arrivals"]?.collection.image?.url ?? collections["new-arrivals"]?.products[0]?.images[0]?.url };
  },
  head: ({ loaderData }) => seo({ ...(loaderData?.image ? { image: loaderData.image } : {}), title: `${siteConfig.name} — Kidswear for girls, boys & babies`, description: siteConfig.description }),
  component: Index,
});

function Index() {
  const { data: products } = useSuspenseQuery(catalogQueryOptions);
  const { data: collections } = useSuspenseQuery(homeCollectionsQueryOptions);
  const best = (g: string) => (collections["best-sellers"]?.products ?? []).filter((p) => collections[g as "girls" | "boys"]?.products.some((x) => x.id === p.id));
  const hero = collections["new-arrivals"]?.collection.image ?? collections["new-arrivals"]?.products[0]?.images[0];
  return (
    <>
      <section className="container-page pt-6"><AgePills /></section>
      <section className="container-page py-6">
        <div className="relative overflow-hidden rounded-3xl">
          <div className="h-[420px] w-full bg-sage-soft md:h-[520px]">{hero && <ProductImageTile image={hero} title="Tiniqo" priority className="h-full w-full" />}</div>
          <div className="absolute inset-y-0 left-0 flex max-w-lg flex-col justify-center gap-4 p-6 md:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sage-deep">{siteConfig.hero.eyebrow}</p>
            <h1 className="text-4xl font-black md:text-5xl">{siteConfig.hero.title}</h1>
            <p className="text-muted-foreground">{siteConfig.hero.subtitle}</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="cta" size="lg"><Link to="/collections/$slug" params={{ slug: "new-arrivals" }}>{siteConfig.hero.primaryCta.label}</Link></Button>
              <Button asChild variant="outline" size="lg"><Link to="/size-chart">{siteConfig.hero.secondaryCta.label}</Link></Button>
            </div>
          </div>
        </div>
      </section>
      <section className="container-page py-4"><TrustStrip /></section>
      <ProductRow title="Girls bestsellers" products={best("girls")} />
      <ProductRow title="Boys bestsellers" products={best("boys")} />
      <ProductRow title="Baby bestsellers" products={best("baby")} />
      <ProductRow title="New arrivals" products={collections["new-arrivals"]?.products ?? []} />

      <section className="container-page space-y-6 py-8 md:py-12" aria-label="Shop by category">
        <SectionHeading title="Shop by category" />
        <ul className="grid gap-4 sm:grid-cols-3">
          {genders.map((g) => (
            <li key={g.slug}>
              <Link to={`/${g.slug}`} className="group relative block overflow-hidden rounded-2xl shadow-soft">
                <ProductImageTile image={g.collection ? collections[g.collection as "girls" | "boys"]?.collection.image ?? collections[g.collection as "girls" | "boys"]?.products[0]?.images[0] : undefined} title={g.label} className="aspect-[4/3] w-full" />
                <span className="absolute inset-x-3 bottom-3 rounded-xl bg-card/95 p-3 backdrop-blur">
                  <span className="block font-heading text-xl font-extrabold">{g.label}</span>
                  <span className="block text-sm text-muted-foreground">{g.blurb}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {garmentTiles.map((t) => (
            <li key={t.slug}>
              <Link to="/collections/$slug" params={{ slug: t.slug }} className="group block overflow-hidden rounded-xl border border-border bg-card shadow-soft">
                <ProductImageTile image={products.find((p) => p.productType.toLowerCase().includes(t.label.split(" ")[0]?.toLowerCase() ?? ""))?.images[0]} title={t.label} className="aspect-square w-full" />
                <span className="block p-3 text-center font-heading font-bold">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page py-8 md:py-12" aria-label="Shop by occasion">
        <SectionHeading title="Shop by occasion" />
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {occasions.map((o) => (
            <li key={o.slug}>
              <Link to="/collections/$slug" params={{ slug: `occasion-${o.slug}` }} className="group block overflow-hidden rounded-xl border border-border bg-card shadow-soft">
                <ProductImageTile image={products.find((p) => p.tags.includes(o.slug))?.images[0]} title={o.label} className="aspect-square w-full" />
                <span className="block p-3">
                  <span className="block font-heading font-bold">{o.label}</span>
                  <span className="block text-xs text-muted-foreground">{o.blurb}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page py-8"><SectionHeading title="Shop by budget" /><BudgetPills /></section>

      <section className="container-page py-8 md:py-12" aria-label="Customer reviews">
        <SectionHeading title="Loved by parents" />
        <p className="text-muted-foreground">No reviews yet.</p>
      </section>

      <section className="container-page grid gap-8 py-8 md:grid-cols-[1fr_2fr] md:py-12" aria-label="Frequently asked questions">
        <div>
          <SectionHeading title="Good to know" />
          <p className="text-muted-foreground">Quick answers on sizing, shipping and exchanges.</p>
          <Button asChild variant="outline" className="mt-4"><Link to="/faq">All FAQs</Link></Button>
        </div>
        <FaqList items={homeFaqs} idPrefix="home-faq" />
      </section>

      <section className="container-page py-8 md:py-12" aria-label="From the journal">
        <SectionHeading title="From the journal" action={<Link to="/blog" className="text-sm font-semibold text-sage-deep hover:underline">Read the journal</Link>} />
        <ul className="grid gap-5 md:grid-cols-3">
          {blogPosts.slice(0, 3).map((post) => (
            <li key={post.slug}>
              <Link to="/blog/$slug" params={{ slug: post.slug }} className="group block h-full overflow-hidden rounded-xl border border-border bg-card shadow-soft">
                <ProductImageTile image={undefined} title={post.title} className="aspect-[3/2] w-full" />
                <span className="block space-y-2 p-5">
                  <span className="block text-xs text-muted-foreground">{formatDate(post.date)} · {post.readMinutes} min read</span>
                  <span className="block font-heading text-lg font-extrabold">{post.title}</span>
                  <span className="block text-sm text-muted-foreground">{post.excerpt}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <NewsletterSection />
    </>
  );
}
