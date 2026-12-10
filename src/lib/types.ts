// Shared domain types. These mirror the Postgres schema in supabase/migrations.

export type Role = "customer" | "maker" | "freelancer" | "admin";

export type ArtKind =
  | "vase"
  | "bowl"
  | "mug"
  | "plate"
  | "textile"
  | "stole"
  | "earrings"
  | "necklace"
  | "bangles"
  | "box"
  | "tray"
  | "elephant"
  | "diya"
  | "bell"
  | "candle"
  | "basket"
  | "painting"
  | "soap"
  | "cushion"
  | "lamp";

export interface Art {
  kind: ArtKind;
  /** main object colour */
  base: string;
  /** accent / pattern colour */
  accent: string;
  /** background tint */
  bg: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  art: Art;
  sortOrder: number;
}

export type VerificationStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "resubmission_required";

export interface Maker {
  id: string;
  slug: string;
  userId?: string | null;
  name: string;
  businessName: string;
  craft: string;
  categoryId: string;
  city: string;
  state: string;
  yearsOfExperience: number;
  shortStory: string;
  biography: string;
  heritage: string;
  process: string[];
  materials: string[];
  impact: string;
  verificationStatus: VerificationStatus;
  verifiedAt?: string | null;
  initials: string;
  portraitTone: string;
  art: Art;
  joinedAt: string;
  featured: boolean;
  avatarUrl?: string | null;
}

export type ProductStatus = "draft" | "pending_review" | "published" | "out_of_stock" | "rejected";

export interface Product {
  id: string;
  slug: string;
  makerId: string;
  categoryId: string;
  name: string;
  shortDescription: string;
  description: string;
  price: number; // INR, whole rupees
  compareAtPrice?: number | null;
  stock: number;
  technique: string;
  materials: string[];
  dimensions: string;
  weight: string;
  care: string;
  shipsIn: string;
  status: ProductStatus;
  featured: boolean;
  art: Art[]; // gallery (first is the cover)
  imageUrls?: string[]; // real photos from storage, preferred when present
  createdAt: string;
  rating: number;
  reviewCount: number;
  moderationNote?: string | null;
}

export interface Review {
  id: string;
  productId: string;
  makerId: string;
  customerId?: string | null;
  customerName: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
}

export type OrderStatus = "placed" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cod" | "demo_online" | "razorpay";
export type PaymentStatus = "pending" | "authorized" | "paid" | "failed" | "refunded";
export type PayoutStatus = "pending" | "processing" | "paid" | "failed";

export interface Address {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  makerId: string;
  productName: string;
  productSlug: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  art: Art;
}

export interface RevenueSplit {
  id: string; // transaction id
  orderId: string;
  makerId: string;
  podId?: string | null;
  grossAmount: number;
  makerShare: number;
  podShare: number;
  platformShare: number;
  makerPct: number;
  podPct: number;
  platformPct: number;
  payoutStatus: PayoutStatus;
  createdAt: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  customerEmail: string;
  address: Address;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string | null;
  status: OrderStatus;
  history: OrderStatusEvent[];
  splits: RevenueSplit[];
  createdAt: string;
  isDemo?: boolean;
}

export interface Notification {
  id: string;
  userId?: string | null;
  type: "order" | "task" | "verification" | "deadline" | "product" | "system";
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  phone?: string;
  avatarUrl?: string | null;
  createdAt: string;
  isDemo?: boolean;
}

export type FreelancerRole = "store_ops" | "content_reach" | "finance_pricing";

export interface FreelancerProfile {
  id: string;
  userId?: string | null;
  name: string;
  initials: string;
  college: string;
  city: string;
  role: FreelancerRole;
  skills: string[];
  availability: "available" | "limited" | "full";
  rating: number;
  completedTasks: number;
  status: "applied" | "onboarding" | "active" | "inactive";
  bio?: string;
  email?: string;
  createdAt?: string;
}

export interface PodMember {
  role: FreelancerRole;
  freelancerId: string;
}

export interface Pod {
  id: string;
  name: string;
  makerId: string | null;
  members: PodMember[];
  /** stored score (0-100) from reviews of the pod's work; completion is computed from tasks */
  performance: number;
  status: "forming" | "active" | "paused";
  createdAt: string;
}

export type TaskStatus = "todo" | "in_progress" | "in_review" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface Deliverable {
  id: string;
  name: string;
  url?: string | null;
  /** private storage path (Supabase mode) */
  storagePath?: string | null;
  addedBy: string;
  addedAt: string;
}

export interface Task {
  id: string;
  podId: string;
  makerId: string;
  assigneeId: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  deliverables: Deliverable[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface StarterKitItem {
  step: number;
  label: string;
  completed: boolean;
  completedAt?: string | null;
}

export interface StarterKit {
  id: string;
  makerId: string;
  status: "in_progress" | "completed";
  items: StarterKitItem[];
}

export interface Shop {
  id: string;
  makerId: string;
  name: string;
  slug: string;
  description: string;
  bannerUrl?: string | null;
  isPublished: boolean;
}

export type DocumentType = "identity" | "business" | "craft_evidence" | "other";

export interface VerificationDocument {
  id: string;
  makerId: string;
  documentType: DocumentType;
  fileName: string;
  storagePath?: string | null;
  status: VerificationStatus;
  reviewerNotes?: string | null;
  submittedAt: string;
}

export interface PayoutTransaction {
  id: string;
  splitId: string;
  recipientType: "maker" | "pod";
  recipientId: string;
  amount: number;
  status: PayoutStatus;
  reference?: string | null;
  createdAt: string;
  paidAt?: string | null;
}

/** A revenue split row joined with its order, as shown in ledgers. */
export interface LedgerRow extends RevenueSplit {
  orderNumber: string;
  orderStatus: OrderStatus;
}

/** Private details of a maker visible to the maker themselves and to admins. */
export interface MakerPrivate {
  email?: string | null;
  phone?: string | null;
  businessType?: string | null;
  reviewerNotes?: string | null;
  submittedAt?: string | null;
}

export type MakerWithPrivate = Maker & MakerPrivate;

export interface ProductFilters {
  q?: string;
  categories?: string[];
  makers?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  sort?: "featured" | "newest" | "price_asc" | "price_desc" | "rating";
}
