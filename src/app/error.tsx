"use client";

import { Container } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="py-24 text-center">
      <h1 className="font-display text-4xl text-forest">Something went wrong</h1>
      <p className="mt-2 text-muted">{error.message || "An unexpected error occurred."}</p>
      <Button className="mt-8" onClick={reset}>Try again</Button>
    </Container>
  );
}
