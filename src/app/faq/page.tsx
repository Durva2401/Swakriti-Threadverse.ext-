import { ProsePage } from "@/components/site/prose-page";
import { businessRules } from "@/lib/config/business";

export const metadata = { title: "FAQ" };

const faqs: [string, string][] = [
  ["What does “Verified Maker” mean?", "Our team has checked the maker's identity, seen their workshop in person or on a video call, and documented that their products are genuinely handmade. Verification documents are kept private."],
  ["How much of my payment reaches the maker?", `${businessRules.revenueSplit.makerPct}% of the item value goes to the maker, ${businessRules.revenueSplit.podPct}% to the student pod that supports them, and ${businessRules.revenueSplit.platformPct}% to Swakriti. You can see the split on every order.`],
  ["How much is shipping?", `Shipping is free on orders above ₹${businessRules.shipping.freeAbove.toLocaleString("en-IN")}. Otherwise a flat ₹${businessRules.shipping.flatFee}.`],
  ["Which payment methods do you accept?", "Cash on Delivery today. UPI, cards and netbanking through Razorpay are coming soon. The prototype also has a simulated online payment for demos."],
  ["Can I cancel an order?", "Yes, until the maker starts processing it. Open the order from My Orders and choose Cancel order."],
  ["Why do handmade pieces vary?", "Small differences in glaze, weave or carving are the mark of the hand. No two pieces are identical, and that is the point."],
  ["Can I review a product?", "Yes, once your order is delivered. Only verified buyers can review."],
];

export default function FAQPage() {
  return (
    <ProsePage eyebrow="Help" title="Frequently asked questions">
      {faqs.map(([q, a]) => (
        <details key={q} className="group rounded-[4px] border border-line bg-white px-5 py-4">
          <summary className="cursor-pointer list-none font-medium text-charcoal marker:hidden">
            <span className="flex items-center justify-between gap-4">{q}<span className="text-gold transition-transform group-open:rotate-45">+</span></span>
          </summary>
          <p className="mt-3 text-sm">{a}</p>
        </details>
      ))}
    </ProsePage>
  );
}
