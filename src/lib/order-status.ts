import type { OrderStatus } from "@/lib/types";

export const statusLabel: Record<OrderStatus, string> = {
  placed: "Order Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const statusTone: Record<OrderStatus, "neutral" | "forest" | "terracotta" | "gold" | "sage" | "muted"> = {
  placed: "gold",
  confirmed: "gold",
  processing: "gold",
  shipped: "sage",
  delivered: "forest",
  cancelled: "muted",
};
