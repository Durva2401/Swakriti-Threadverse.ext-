import { ProsePage } from "@/components/site/prose-page";
import { businessRules } from "@/lib/config/business";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Legal" title="Terms of Use" updated="28 November 2026">
      <p><strong>Draft for the prototype.</strong> These terms need legal review before launch.</p>
      <h2>The marketplace</h2>
      <p>Swakriti connects buyers with independent verified makers. Each product is made and shipped by the maker named on its page.</p>
      <h2>Revenue split</h2>
      <p>
        For each order, the item value after discounts is shared {businessRules.revenueSplit.makerPct}% to the maker, {businessRules.revenueSplit.podPct}% to the maker&apos;s freelance pod and {businessRules.revenueSplit.platformPct}% to Swakriti. Shipping, taxes, payment-gateway fees and refunds are handled separately.
      </p>
      <h2>Prototype notice</h2>
      <p>In demo mode, orders, payments and payouts are simulated. No money is collected or transferred.</p>
    </ProsePage>
  );
}
