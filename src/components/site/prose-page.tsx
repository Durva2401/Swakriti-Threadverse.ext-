import { Container } from "@/components/ui/misc";

export function ProsePage({ eyebrow, title, updated, children }: { eyebrow: string; title: string; updated?: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-3xl py-16">
      <p className="eyebrow text-terracotta">{eyebrow}</p>
      <h1 className="mt-2 font-display text-[2.8rem] text-forest">{title}</h1>
      {updated && <p className="mt-1 text-sm text-muted">Last updated {updated}</p>}
      <div className="prose-swk mt-8 space-y-5 leading-relaxed text-charcoal/80 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-forest [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </div>
    </Container>
  );
}
