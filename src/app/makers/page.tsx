"use client";

import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { MakerCard } from "@/components/site/maker-card";
import { Container, EmptyState, Skeleton } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export default function MakersPage() {
  const { data: makers, loading } = useData((r) => r.listMakers());
  const { data: products } = useData((r) => r.listProducts());
  const { data: categories } = useData((r) => r.listCategories());
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (makers ?? []).filter(
      (m) =>
        (!cat || m.categoryId === cat) &&
        (!t || [m.name, m.craft, m.city, m.state, m.businessName].join(" ").toLowerCase().includes(t)),
    );
  }, [makers, q, cat]);

  return (
    <>
      <section className="paper border-b border-line">
        <Container className="py-14">
          <p className="eyebrow text-terracotta">Discover makers</p>
          <h1 className="mt-2 max-w-3xl font-display text-[2.8rem] leading-[1.05] text-forest sm:text-[3.6rem]">
            Meet the people whose hands made it
          </h1>
          <p className="mt-4 max-w-2xl text-muted">
            Potters, weavers, carvers and metalsmiths from across India. Every one verified in person: identity, workshop and craft.
          </p>
          <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative md:w-80">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name, craft or city"
                aria-label="Search makers"
                className="h-11 w-full rounded-[6px] border border-line bg-white pl-10 pr-3 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Pill active={!cat} onClick={() => setCat(null)}>All crafts</Pill>
              {categories?.filter((c) => makers?.some((m) => m.categoryId === c.id)).map((c) => (
                <Pill key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Pill>
              ))}
            </div>
          </div>
        </Container>
      </section>
      <Container className="py-12">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[420px]" />)}
          </div>
        ) : list.length === 0 ? (
          <EmptyState icon={<Users className="h-8 w-8" />} title="No makers match that search" description="Try a craft like “weaving” or a place like “Kutch”." />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.map((m) => (
              <MakerCard
                key={m.id}
                maker={m}
                categoryName={categories?.find((c) => c.id === m.categoryId)?.name}
                products={(products ?? []).filter((p) => p.makerId === m.id)}
              />
            ))}
          </div>
        )}
      </Container>
    </>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", active ? "border-forest bg-forest text-ivory" : "border-line bg-white hover:border-forest/40")}
    >
      {children}
    </button>
  );
}
