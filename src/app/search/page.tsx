"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { ProductCard, ProductCardSkeleton } from "@/components/site/product-card";
import { MakerCard } from "@/components/site/maker-card";
import { Container, EmptyState } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

export default function SearchPage() {
  return (
    <Suspense>
      <Results />
    </Suspense>
  );
}

function Results() {
  const q = useSearchParams().get("q") ?? "";
  const { data: products, loading } = useData((r) => r.listProducts({ q }), [q]);
  const { data: makers } = useData((r) => r.listMakers());
  const t = q.toLowerCase();
  const matchedMakers = (makers ?? []).filter((m) => [m.name, m.craft, m.city, m.state, m.businessName].join(" ").toLowerCase().includes(t));

  return (
    <Container className="py-12">
      <p className="eyebrow text-terracotta">Search</p>
      <h1 className="mt-2 font-display text-[2.6rem] text-forest">Results for “{q}”</h1>
      {!loading && products?.length === 0 && matchedMakers.length === 0 ? (
        <EmptyState className="mt-8" icon={<SearchX className="h-8 w-8" />} title="No matches" description="Try a craft (pottery, weaving), a material (brass, cotton) or a place (Kutch, Jaipur)." action={<ButtonLink href="/shop">Browse all handmade</ButtonLink>} />
      ) : (
        <>
          {matchedMakers.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-5 font-display text-2xl text-forest">Makers ({matchedMakers.length})</h2>
              <div className="grid gap-6 md:grid-cols-3">
                {matchedMakers.slice(0, 3).map((m) => <MakerCard key={m.id} maker={m} />)}
              </div>
            </section>
          )}
          <section className="mt-12">
            <h2 className="mb-5 font-display text-2xl text-forest">Products ({products?.length ?? 0})</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
              {loading ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />) : products?.map((p) => <ProductCard key={p.id} product={p} maker={makers?.find((m) => m.id === p.makerId)} />)}
            </div>
          </section>
        </>
      )}
    </Container>
  );
}
