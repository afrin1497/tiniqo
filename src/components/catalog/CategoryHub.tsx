import { Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/common/PageHeader";
import { AgePills, BudgetPills } from "@/components/common/Pills";
import { SectionHeading } from "@/components/common/SectionHeading";
import { ProductCard } from "@/components/product/ProductCard";
import { useSuspenseQuery } from "@tanstack/react-query";
import { categoryQueryOptions } from "@/lib/products";
import { ProductImageTile } from "@/components/common/ProductImage";
import { type Gender, type Product } from "@/data";
import { genders } from "@/data/taxonomy";

const tiles: { slug: string; label: string; pick: (p: Product) => boolean }[] = [
  { slug: "ethnic", label: "Ethnic", pick: (p) => p.tags.includes("ethnic") },
  { slug: "party", label: "Party", pick: (p) => p.tags.includes("party") },
  { slug: "casual", label: "Casual", pick: (p) => p.tags.includes("casual") },
  { slug: "new-arrivals", label: "New arrivals", pick: (p) => p.badges.includes("new") },
  { slug: "sale", label: "Sale", pick: (p) => p.compareAtPrice !== null && p.compareAtPrice > p.price },
  { slug: "all", label: "Shop all", pick: () => true },
];

export function CategoryHub({ gender }: { gender: Gender }) {
  const meta = genders.find((g) => g.slug === gender);
  const { data: list } = useSuspenseQuery(categoryQueryOptions(gender));
  if (!meta) return null;
  const best = list;

  return (
    <>
      <PageHeader title={meta.label} description={meta.blurb} crumbs={[{ label: meta.label }]} />
      <div className="container-page space-y-12 py-10">
        <section aria-label={`${meta.label} collections`}>
          <SectionHeading title="Shop collections" />
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {tiles.map((t) => {
              const cover = list.find(t.pick) ?? list[0];
              return (
                <li key={t.slug}>
                  <Link to="/collections/$slug" params={{ slug: t.slug === "all" ? gender : `${gender}-${t.slug}` }}
                    className="group block overflow-hidden rounded-xl border border-border bg-card shadow-soft transition-shadow hover:shadow-lift">
                    <ProductImageTile image={cover?.images[0]} title={t.label} className="aspect-square w-full" />
                    <span className="block p-3 text-center font-heading font-bold">{t.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <section><SectionHeading title="Shop by age" /><AgePills gender={gender} /></section>
        <section><SectionHeading title="Shop by price" /><BudgetPills gender={gender} /></section>
        <section aria-label={`${meta.label} bestsellers`}>
          <SectionHeading title={`Shop ${meta.label}`} />
          {list.length === 0 && <div className="py-10 text-center"><h2 className="text-xl font-bold">Coming soon</h2><p className="mt-2 text-muted-foreground">New little favourites are on their way. Please check back soon.</p></div>}
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {best.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
