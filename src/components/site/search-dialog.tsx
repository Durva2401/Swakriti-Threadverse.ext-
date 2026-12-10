"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { useData } from "@/lib/hooks/use-data";
import { inr } from "@/lib/utils";
import { CraftArt } from "@/components/craft-art";
import { Avatar, VerifiedBadge } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";

export function SearchDialog({ open, onClose: close }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const onClose = () => {
    setQ("");
    close();
  };
  const { data: products } = useData((r) => r.listProducts(), []);
  const { data: makers } = useData((r) => r.listMakers(), []);
  const { data: categories } = useData((r) => r.listCategories(), []);

  const term = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return { products: [], makers: [], categories: [] };
    const has = (s: string) => s.toLowerCase().includes(term);
    return {
      products: (products ?? []).filter((p) => has(p.name) || has(p.technique) || p.materials.some(has)).slice(0, 5),
      makers: (makers ?? []).filter((m) => has(m.name) || has(m.craft) || has(m.city) || has(m.businessName)).slice(0, 4),
      categories: (categories ?? []).filter((c) => has(c.name)).slice(0, 3),
    };
  }, [term, products, makers, categories]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  const none = term && !results.products.length && !results.makers.length && !results.categories.length;

  return (
    <Dialog open={open} onClose={onClose} title="Search Swakriti" className="!top-[12vh] !translate-y-0 max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (term) go(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
        className="border-b border-line px-6 py-4"
      >
        <div className="flex items-center gap-3">
          <Search className="h-5 w-5 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pottery, Kutch weaving, brass, a maker's name…"
            className="h-10 flex-1 bg-transparent text-[1.02rem] outline-none placeholder:text-muted/70"
            aria-label="Search"
          />
        </div>
      </form>
      <div className="px-3 py-3">
        {!term && (
          <div className="px-3 py-4">
            <p className="eyebrow mb-3 text-muted">Popular searches</p>
            <div className="flex flex-wrap gap-2">
              {["Blue pottery", "Kutch shawl", "Kundan", "Dhokra", "Chikankari", "Brass diya", "Gond painting"].map((s) => (
                <button key={s} onClick={() => setQ(s)} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-forest/40">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {none && <p className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”. Try a craft, a material or a city.</p>}
        {results.categories.length > 0 && (
          <Group title="Categories">
            {results.categories.map((c) => (
              <Row key={c.id} onClick={() => go(`/shop?category=${c.slug}`)}>
                <span className="text-sm">{c.name}</span>
              </Row>
            ))}
          </Group>
        )}
        {results.makers.length > 0 && (
          <Group title="Makers">
            {results.makers.map((m) => (
              <Row key={m.id} onClick={() => go(`/makers/${m.slug}`)}>
                <Avatar initials={m.initials} tone={m.portraitTone} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{m.name}</span>
                  <span className="block truncate text-xs text-muted">{m.craft} · {m.city}</span>
                </span>
                <VerifiedBadge compact />
              </Row>
            ))}
          </Group>
        )}
        {results.products.length > 0 && (
          <Group title="Products">
            {results.products.map((p) => (
              <Row key={p.id} onClick={() => go(`/products/${p.slug}`)}>
                <span className="h-12 w-10 shrink-0 overflow-hidden rounded">
                  <CraftArt art={p.art[0]} imageUrl={p.imageUrls?.[0]} label={p.name} framed={false} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                <span className="text-sm font-medium">{inr(p.price)}</span>
              </Row>
            ))}
          </Group>
        )}
        {term && !none && (
          <Link href={`/search?q=${encodeURIComponent(q.trim())}`} onClick={onClose} className="mx-3 mt-2 flex items-center justify-between rounded-md bg-sage/60 px-3 py-2.5 text-sm font-medium text-forest">
            See all results for “{q}” <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </Dialog>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-2">
      <p className="eyebrow px-3 pb-1 pt-2 text-muted">{title}</p>
      {children}
    </div>
  );
}

function Row({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-forest/[0.05]">
      {children}
    </button>
  );
}
