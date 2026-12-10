import type { FreelancerRole, PayoutStatus, ProductStatus, TaskPriority, TaskStatus, VerificationStatus } from "@/lib/types";

type Tone = "neutral" | "forest" | "terracotta" | "gold" | "sage" | "muted";

export const roleLabel: Record<FreelancerRole, string> = {
  store_ops: "Store & Operations",
  content_reach: "Content & Reach",
  finance_pricing: "Finance & Pricing",
};
export const roleOrder: FreelancerRole[] = ["store_ops", "content_reach", "finance_pricing"];

export const verificationLabel: Record<VerificationStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  resubmission_required: "Resubmission required",
};
export const verificationTone: Record<VerificationStatus, Tone> = {
  draft: "muted",
  submitted: "gold",
  under_review: "gold",
  approved: "forest",
  rejected: "terracotta",
  resubmission_required: "terracotta",
};

export const productStatusLabel: Record<ProductStatus, string> = {
  draft: "Draft",
  pending_review: "Pending review",
  published: "Published",
  out_of_stock: "Out of stock",
  rejected: "Rejected",
};
export const productStatusTone: Record<ProductStatus, Tone> = {
  draft: "muted",
  pending_review: "gold",
  published: "forest",
  out_of_stock: "neutral",
  rejected: "terracotta",
};

export const taskStatusLabel: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  completed: "Completed",
};
export const taskColumns: TaskStatus[] = ["todo", "in_progress", "in_review", "completed"];
export const priorityTone: Record<TaskPriority, Tone> = { high: "terracotta", medium: "gold", low: "muted" };

export const payoutLabel: Record<PayoutStatus, string> = { pending: "Pending", processing: "Processing", paid: "Paid", failed: "Failed" };
export const payoutTone: Record<PayoutStatus, Tone> = { pending: "gold", processing: "sage", paid: "forest", failed: "muted" };

export const freelancerStatusLabel = { applied: "Applied", onboarding: "Onboarding", active: "Active", inactive: "Inactive" } as const;
export const availabilityLabel = { available: "Available", limited: "Limited", full: "Fully booked" } as const;
