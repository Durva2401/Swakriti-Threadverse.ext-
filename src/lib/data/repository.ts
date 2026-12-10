import type {
  Address,
  Category,
  Deliverable,
  DocumentType,
  FreelancerProfile,
  FreelancerRole,
  LedgerRow,
  Maker,
  MakerWithPrivate,
  Notification,
  Order,
  OrderStatus,
  PaymentMethod,
  PayoutStatus,
  PayoutTransaction,
  Pod,
  Product,
  ProductFilters,
  ProductStatus,
  Review,
  Shop,
  StarterKit,
  Task,
  TaskComment,
  TaskPriority,
  TaskStatus,
  VerificationDocument,
  VerificationStatus,
} from "@/lib/types";

export type DataMode = "demo" | "supabase";

export interface PlaceOrderInput {
  items: { productId: string; quantity: number }[];
  address: Address;
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
}

export interface LeadInput {
  kind: "maker" | "freelancer" | "contact";
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  detail?: string;
  message?: string;
}

export interface ReviewInput {
  productId: string;
  rating: number;
  title: string;
  body: string;
}

export interface MakerApplicationInput {
  fullName: string;
  phone: string;
  city: string;
  state: string;
  businessName: string;
  categoryId: string;
  craft: string;
  businessDescription: string;
  yearsOfExperience: number;
  businessType: string;
  shortStory: string;
  biography: string;
  process: string[];
  materials: string[];
}

export interface MakerProfileInput {
  fullName?: string;
  craft?: string;
  city?: string;
  state?: string;
  yearsOfExperience?: number;
  shortStory?: string;
  biography?: string;
  heritage?: string;
  impact?: string;
  process?: string[];
  materials?: string[];
  avatarUrl?: string | null;
  phone?: string;
}

export interface ShopInput {
  name?: string;
  description?: string;
  bannerUrl?: string | null;
}

export interface ProductInput {
  name: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  technique: string;
  materials: string[];
  dimensions: string;
  weight: string;
  care: string;
  shipsIn: string;
  /** makers may only choose draft or pending_review (or out_of_stock for a live product) */
  status: ProductStatus;
  imageUrls: string[];
}

export interface TaskInput {
  podId: string;
  makerId: string;
  assigneeId: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string | null;
}

export interface FreelancerApplicationInput {
  fullName: string;
  college: string;
  city: string;
  role: FreelancerRole;
  skills: string[];
  availability: FreelancerProfile["availability"];
  bio: string;
}

export interface LedgerFilter {
  makerId?: string;
  podIds?: string[];
}

export type UploadKind = "product" | "banner" | "avatar" | "document" | "deliverable";

/**
 * Maker, freelancer and admin workspaces. In Supabase mode every call is still
 * checked by Row Level Security and security-definer functions; the UI never
 * decides who is allowed to do what.
 */
export interface WorkspaceRepository {
  // Who am I in the workspace?
  getMyMaker(userId: string): Promise<MakerWithPrivate | null>;
  getMyFreelancer(userId: string): Promise<FreelancerProfile | null>;

  // Files: returns a URL to show (public URL or data URL) and a storage path for private files
  uploadFile(userId: string, kind: UploadKind, file: File, scope?: string): Promise<{ url: string | null; path: string | null; name: string }>;
  getPrivateFileUrl(kind: "document" | "deliverable", path: string): Promise<string | null>;

  // Maker onboarding & verification
  saveMakerApplication(userId: string, input: MakerApplicationInput, makerId?: string): Promise<MakerWithPrivate>;
  addVerificationDocument(makerId: string, doc: { documentType: DocumentType; fileName: string; storagePath: string | null }): Promise<VerificationDocument>;
  removeVerificationDocument(docId: string): Promise<void>;
  listVerificationDocuments(makerId: string): Promise<VerificationDocument[]>;
  submitMakerApplication(makerId: string): Promise<void>;

  // Maker workspace
  getShop(makerId: string): Promise<Shop | null>;
  updateShop(makerId: string, input: ShopInput): Promise<void>;
  updateMakerProfile(makerId: string, input: MakerProfileInput): Promise<void>;
  listMakerProducts(makerId: string): Promise<Product[]>;
  saveProduct(makerId: string, input: ProductInput, productId?: string): Promise<Product>;
  deleteProduct(productId: string): Promise<void>;
  listMakerOrders(makerId: string): Promise<Order[]>;
  updateOrderStatus(orderId: string, status: OrderStatus, note?: string): Promise<void>;

  // Money
  listLedger(filter?: LedgerFilter): Promise<LedgerRow[]>;
  listPayouts(filter?: LedgerFilter): Promise<PayoutTransaction[]>;

  // Pods, tasks, starter kits
  listPods(filter?: { makerId?: string; freelancerId?: string }): Promise<Pod[]>;
  listFreelancers(): Promise<FreelancerProfile[]>;
  listTasks(filter?: { podIds?: string[]; makerId?: string }): Promise<Task[]>;
  saveTask(input: TaskInput, taskId?: string): Promise<Task>;
  updateTaskStatus(taskId: string, status: TaskStatus): Promise<void>;
  addDeliverable(taskId: string, d: Omit<Deliverable, "id" | "addedAt">): Promise<void>;
  listTaskComments(taskId: string): Promise<TaskComment[]>;
  addTaskComment(taskId: string, authorName: string, body: string): Promise<void>;
  getStarterKit(makerId: string): Promise<StarterKit | null>;
  listStarterKits(): Promise<StarterKit[]>;
  setStarterKitItem(kitId: string, step: number, completed: boolean): Promise<void>;

  // Freelancer onboarding
  saveFreelancerApplication(userId: string, email: string, input: FreelancerApplicationInput, freelancerId?: string): Promise<FreelancerProfile>;
  completeFreelancerOnboarding(freelancerId: string): Promise<void>;

  // Admin
  listAllMakers(): Promise<MakerWithPrivate[]>;
  reviewMakerApplication(makerId: string, decision: Extract<VerificationStatus, "under_review" | "approved" | "rejected" | "resubmission_required">, notes?: string): Promise<void>;
  listAllProducts(): Promise<Product[]>;
  moderateProduct(productId: string, decision: "approve" | "reject" | "remove", note?: string): Promise<void>;
  listAllOrders(): Promise<Order[]>;
  reviewFreelancer(freelancerId: string, decision: "approve" | "reject"): Promise<void>;
  createPod(name: string, members: Partial<Record<FreelancerRole, string>>, makerId?: string | null): Promise<Pod>;
  setPodMember(podId: string, role: FreelancerRole, freelancerId: string): Promise<void>;
  assignPodToMaker(podId: string, makerId: string): Promise<void>;
  autoAssignPod(makerId: string): Promise<Pod>;
  simulatePayout(splitId: string, status: PayoutStatus): Promise<void>;
}

/**
 * Every screen talks to data through this interface. `DemoRepository` keeps
 * everything in the browser; `SupabaseRepository` uses Postgres + RLS.
 */
export interface Repository extends WorkspaceRepository {
  readonly mode: DataMode;

  listCategories(): Promise<Category[]>;
  listMakers(): Promise<Maker[]>;
  getMaker(slug: string): Promise<Maker | null>;
  listProducts(filters?: ProductFilters): Promise<Product[]>;
  getProduct(slug: string): Promise<Product | null>;
  listReviews(by: { productId?: string; makerId?: string }): Promise<Review[]>;
  addReview(userId: string, customerName: string, input: ReviewInput): Promise<Review>;
  canReview(userId: string, productId: string): Promise<boolean>;

  placeOrder(userId: string, input: PlaceOrderInput): Promise<Order>;
  listOrders(userId: string): Promise<Order[]>;
  getOrder(orderId: string): Promise<Order | null>;
  cancelOrder(orderId: string): Promise<void>;
  /** Demo only: move an order to its next status so tracking can be shown. */
  simulateNextStatus?(orderId: string): Promise<void>;

  getWishlist(userId: string): Promise<string[]>;
  toggleWishlist(userId: string, productId: string): Promise<boolean>;

  listNotifications(userId: string): Promise<Notification[]>;
  markNotificationsRead(userId: string): Promise<void>;

  subscribeNewsletter(email: string): Promise<void>;
  submitLead(lead: LeadInput): Promise<void>;
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

export function applyProductFilters(products: Product[], makers: Maker[], f: ProductFilters = {}): Product[] {
  const q = f.q?.trim().toLowerCase();
  let list = products.filter((p) => p.status === "published" || p.status === "out_of_stock");
  if (q) {
    list = list.filter((p) => {
      const m = makers.find((x) => x.id === p.makerId);
      const hay = [p.name, p.shortDescription, p.technique, ...p.materials, m?.name, m?.craft, m?.city, m?.businessName]
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((t) => hay.includes(t));
    });
  }
  if (f.categories?.length) list = list.filter((p) => f.categories!.includes(p.categoryId));
  if (f.makers?.length) list = list.filter((p) => f.makers!.includes(p.makerId));
  if (f.minPrice != null) list = list.filter((p) => p.price >= f.minPrice!);
  if (f.maxPrice != null) list = list.filter((p) => p.price <= f.maxPrice!);
  if (f.inStockOnly) list = list.filter((p) => p.stock > 0);
  if (f.featuredOnly) list = list.filter((p) => p.featured);
  const sorted = [...list];
  switch (f.sort ?? "featured") {
    case "newest":
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "price_asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.stock > 0) - Number(a.stock > 0) || b.createdAt.localeCompare(a.createdAt));
  }
  return sorted;
}

export function withRatings(products: Product[], reviews: Review[]): Product[] {
  return products.map((p) => {
    const rs = reviews.filter((r) => r.productId === p.id);
    const rating = rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10 : 0;
    return { ...p, rating, reviewCount: rs.length };
  });
}
