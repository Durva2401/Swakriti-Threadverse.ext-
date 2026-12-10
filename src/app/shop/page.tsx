"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search, PackageSearch } from "lucide-react";
import type { ProductFilters } from "@/lib/types";
import { useData } from "@/lib/hooks/use-data";
import { ProductCard, ProductCardSkeleton } from "@/components/site/product-card";
import { Container, EmptyState, ErrorState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const priceBands = [
  { id: "u1000", label: "Under ₹1,000", min: undefined, max: 999 },
  { id: "1000-2000", label: "₹1,000 – ₹2,000", min: 1000, max: 2000 },
  { id: "2000-4000", label: "₹2,000 – ₹4,000", min: 2000, max: 4000 },
  { id: "4000p", label: "₹4,000 and above", min: 4000, max: undefined },
];

const sorts: { id: NonNullable<ProductFilters["sort"]>; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
  { id: "rating", label: "Top rated" },
];

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <Shop />
    </Suspense>
  );
}

function ShopSkeleton() {
  return (
    <Container className="py-12">
      <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </Container>
  );
}

function Shop() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [qInput, setQInput] = useState(params.get("q") ?? "");

  const { data: categories } = useData((r) => r.listCategories());
  const { data: makers } = useData((r) => r.listMakers());

  const catSlugs = params.getAll("category");
  const makerSlugs = params.getAll("maker");
  const band = priceBands.find((b) => b.id === params.get("price"));
  const sort = (params.get("sort") as ProductFilters["sort"]) ?? "featured";
  const inStock = params.get("stock") === "1";
  const q = params.get("q") ?? "";

  const paramsKey = params.toString();
  const filters: ProductFilters = useMemo(
    () => ({
      q: q || undefined,
      categories: catSlugs.map((s) => categories?.find((c) => c.slug === s)?.id).filter(Boolean) as string[],
      makers: makerSlugs.map((s) => makers?.find((m) => m.slug === s)?.id).filter(Boolean) as string[],
      minPrice: band?.min,
      maxPrice: band?.max,
      inStockOnly: inStock,
      sort,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paramsKey, categories, makers],
  );

  const ready = !!categories && !!makers;
  const { data: products, loading, error, reload } = useData(
    (r) => (ready ? r.listProducts(filters) : Promise.resolve(undefined)),
    [JSON.stringify(filters), ready],
  );

  function update(mut: (p: URLSearchParams) => void) {
    const next = new URLSearchParams(params.toString());
    mut(next);
    router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  }
  const toggleMulti = (key: string, value: string) =>
    update((p) => {
      const cur = p.getAll(key);
      p.delete(key);
      (cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]).forEach((v) => p.append(key, v));
    });

  const activeCount = catSlugs.length + makerSlugs.length + (band ? 1 : 0) + (inStock ? 1 : 0) + (q ? 1 : 0);
  const title = catSlugs.length === 1 ? categories?.find((c) => c.slug === catSlugs[0])?.name ?? "Shop" : "Shop handmade";
  const desc = catSlugs.length === 1 ? categories?.find((c) => c.slug === catSlugs[0])?.description : "Every piece is made by hand by a maker Swakriti has met and verified.";

  const filterPanel = (
    <div className="space-y-8">
      <FilterGroup title="Category">
        {categories?.map((c) => (
          <Check key={c.id} label={c.name} checked={catSlugs.includes(c.slug)} onChange={() => toggleMulti("category", c.slug)} />
        ))}
      </FilterGroup>
      <FilterGroup title="Price">
        {priceBands.map((b) => (
          <label key={b.id} className="flex cursor-pointer items-center gap-3 py-1 text-sm">
            <input
              type="radio"
              name="price"
              className="h-4 w-4 accent-forest"
              checked={band?.id === b.id}
              onChange={() => update((p) => p.set("price", b.id))}
            />
            {b.label}
          </label>
        ))}
        {band && (
          <button className="mt-1 text-xs font-medium text-forest underline" onClick={() => update((p) => p.delete("price"))}>
            Any price
          </button>
        )}
      </FilterGroup>
      <FilterGroup title="Availability">
        <Check label="In stock only" checked={inStock} onChange={() => update((p) => (inStock ? p.delete("stock") : p.set("stock", "1")))} />
      </FilterGroup>
      <FilterGroup title="Maker">
        <div className="max-h-64 overflow-y-auto pr-1">
          {makers?.map((m) => (
            <Check key={m.id} label={`${m.name}`} sub={m.city.split(",")[0]} checked={makerSlugs.includes(m.slug)} onChange={() => toggleMulti("maker", m.slug)} />
          ))}
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <>
      <section className="paper border-b border-line">
        <Container className="py-12">
          <p className="eyebrow text-terracotta">Shop</p>
          <h1 className="mt-2 font-display text-[2.8rem] leading-tight text-forest sm:text-[3.4rem]">{title}</h1>
          {desc && <p className="mt-2 max-w-xl text-muted">{desc}</p>}
          <form
            className="mt-6 flex max-w-xl items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              update((p) => (qInput.trim() ? p.set("q", qInput.trim()) : p.delete("q")));
            }}
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Search by product, craft, material or maker"
                className="h-12 w-full rounded-[6px] border border-line bg-white pl-10 pr-3 text-sm focus:border-forest focus:outline-none"
                aria-label="Search products"
              />
            </div>
            <Button type="submit" size="lg">Search</Button>
          </form>
        </Container>
      </section>

      <Container className="grid gap-10 py-10 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          {filterPanel}
        </aside>

        <div>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && `(${activeCount})`}
            </Button>
            <p className="text-sm text-muted" aria-live="polite">
              {products ? `${products.length} ${products.length === 1 ? "piece" : "pieces"}` : "Loading…"}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="sort" className="text-sm text-muted">Sort</label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => update((p) => p.set("sort", e.target.value))}
                className="h-9 rounded-[6px] border border-line bg-white px-2.5 text-sm focus:border-forest focus:outline-none"
              >
                {sorts.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {activeCount > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              {q && <Chip label={`“${q}”`} onRemove={() => { setQInput(""); update((p) => p.delete("q")); }} />}
              {catSlugs.map((s) => (
                <Chip key={s} label={categories?.find((c) => c.slug === s)?.name ?? s} onRemove={() => toggleMulti("category", s)} />
              ))}
              {makerSlugs.map((s) => (
                <Chip key={s} label={makers?.find((m) => m.slug === s)?.name ?? s} onRemove={() => toggleMulti("maker", s)} />
              ))}
              {band && <Chip label={band.label} onRemove={() => update((p) => p.delete("price"))} />}
              {inStock && <Chip label="In stock" onRemove={() => update((p) => p.delete("stock"))} />}
              <button className="text-sm font-medium text-forest underline underline-offset-4" onClick={() => { setQInput(""); router.replace(pathname); }}>
                Clear all
              </button>
            </div>
          )}

          {error ? (
            <ErrorState message={error.message} onRetry={reload} />
          ) : loading || !products ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-8 w-8" />}
              title="Nothing matches those filters"
              description="Try removing a filter or searching for a broader craft like “pottery” or “brass”."
              action={<Button variant="outline" onClick={() => { setQInput(""); router.replace(pathname); }}>Clear filters</Button>}
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} maker={makers?.find((m) => m.id === p.makerId)} />
              ))}
            </div>
          )}
        </div>
      </Container>

      <Dialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" side="left">
        <div className="px-6 py-6">{filterPanel}</div>
        <div className="sticky bottom-0 border-t border-line bg-ivory p-4">
          <Button className="w-full" onClick={() => setFiltersOpen(false)}>
            Show {products?.length ?? ""} results
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-3 text-charcoal">{title}</legend>
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  );
}

function Check({ label, sub, checked, onChange }: { label: string; sub?: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-3 rounded py-1 text-sm", checked && "font-medium text-forest")}>
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded accent-forest" />
      <span className="flex-1">{label}</span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </label>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1 text-sm text-forest">
      {label}
      <button onClick={onRemove} aria-label={`Remove ${label}`} className="rounded-full p-0.5 hover:bg-forest/10">
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

