/**
 * Swakriti business rules.
 *
 * These are the single source of truth for the prototype. The same values are
 * stored in the `platform_settings` table so the Postgres `place_order`
 * function uses identical numbers. Change them here AND in the table before a
 * real launch. Nothing else in the app hardcodes these percentages.
 */
export const businessRules = {
  currency: "INR",
  revenueSplit: {
    makerPct: 65,
    podPct: 15,
    platformPct: 20,
  },
  shipping: {
    flatFee: 79,
    freeAbove: 999,
  },
  /**
   * Simplified calculation used by the prototype:
   *   eligible amount = item line totals minus that line's share of any coupon discount.
   * Shipping, taxes (GST), payment-gateway fees and refunds are NOT part of the
   * eligible amount. They will be configured separately before launch.
   */
  eligibleAmountNote:
    "Split is calculated on item value after coupon discount. Shipping, GST, gateway fees and refunds are excluded and handled separately.",
  coupons: [
    { code: "SWAKRITI10", kind: "percent", value: 10, minSubtotal: 0, label: "10% off your first handmade order" },
    { code: "HANDMADE200", kind: "flat", value: 200, minSubtotal: 1500, label: "₹200 off orders above ₹1,500" },
  ] as const,
  /**
   * How a pod's 15% share is divided between its three members in the prototype:
   * equally, one third each (the last member absorbs rounding). Real pod payouts
   * may weight by tasks or hours; change this rule before launch.
   */
  podShareNote: "Each pod member receives one third of the pod's share.",
  /** Days before a task's deadline when a reminder notification is sent. */
  deadlineReminderDays: 2,
  starterKitSteps: [
    "Maker profile completed",
    "Craft story written",
    "Product photography completed",
    "Product catalog created",
    "Pricing reviewed",
    "Store banner created",
    "Social media content prepared",
    "Store published",
  ],
  pilot: {
    targetMakers: 20,
    targetFreelancers: 60,
    cluster: "Vadodara craft cluster",
  },
} as const;

export type Coupon = (typeof businessRules.coupons)[number];
