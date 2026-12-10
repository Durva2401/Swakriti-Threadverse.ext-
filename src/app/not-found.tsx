import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="font-display text-8xl text-gold">404</p>
      <h1 className="mt-4 font-display text-4xl text-forest">This page wandered off</h1>
      <p className="mt-2 text-muted">Like a hand-thrown pot, no two URLs are quite alike. Let&apos;s get you somewhere useful.</p>
      <div className="mt-8 flex justify-center gap-3">
        <ButtonLink href="/">Home</ButtonLink>
        <ButtonLink href="/shop" variant="outline">Shop handmade</ButtonLink>
      </div>
    </Container>
  );
}
