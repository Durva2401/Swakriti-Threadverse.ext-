"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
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
  PayoutStatus,
  PayoutTransaction,
  Pod,
  Product,
  Review,
  Shop,
  StarterKit,
  Task,
  TaskComment,
  TaskStatus,
  VerificationDocument,
  VerificationStatus,
} from "@/lib/types";
import { slugify } from "@/lib/utils";
import { getSupabase, supabaseUrl } from "@/lib/supabase/client";
import {
  applyProductFilters,
  type FreelancerApplicationInput,
  type LeadInput,
  type LedgerFilter,
  type MakerApplicationInput,
  type MakerProfileInput,
  type PlaceOrderInput,
  type ProductInput,
  type Repository,
  type ReviewInput,
  type ShopInput,
  type TaskInput,
  type UploadKind,
} from "./repository";
import { emitDataChange } from "./events";

const publicImage = (path: string) =>
  path.startsWith("http") ? path : `${supabaseUrl}/storage/v1/object/public/product-images/${path}`;

const toCategory = (r: any): Category => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  description: r.description,
  art: r.art,
  sortOrder: r.sort_order,
});

const toMaker = (r: any): Maker => ({
  id: r.id,
  slug: r.slug,
  userId: r.user_id,
  name: r.full_name,
  businessName: (Array.isArray(r.shops) ? r.shops[0]?.name : r.shops?.name) ?? r.full_name,
  craft: r.craft,
  categoryId: r.category_id,
  city: r.city,
  state: r.state,
  yearsOfExperience: r.years_experience,
  shortStory: r.short_story,
  biography: r.biography,
  heritage: r.heritage,
  process: r.process ?? [],
  materials: r.materials ?? [],
  impact: r.impact,
  verificationStatus: r.verification_status,
  verifiedAt: r.verified_at,
  initials: r.initials,
  portraitTone: r.portrait_tone,
  art: r.art ?? { kind: "vase", base: r.portrait_tone, accent: "#F8F5EF", bg: "#E5EBDD" },
  joinedAt: r.created_at,
  featured: r.featured,
  avatarUrl: r.avatar_url ?? null,
});

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

const toMakerPrivate = (r: any): MakerWithPrivate => {
  const docs = [...(r.maker_verification ?? [])].sort((a: any, b: any) => (b.submitted_at ?? "").localeCompare(a.submitted_at ?? ""));
  return {
    ...toMaker(r),
    email: one(r.profiles)?.email ?? null,
    phone: one(r.profiles)?.phone ?? null,
    businessType: r.business_type,
    reviewerNotes: docs.find((d: any) => d.reviewer_notes)?.reviewer_notes ?? null,
    submittedAt: r.verification_status === "draft" ? null : docs[0]?.submitted_at ?? null,
  };
};
const MAKER_PRIVATE_SELECT = "*, shops(name), profiles(email, phone), maker_verification(reviewer_notes, submitted_at)";

const toFreelancer = (r: any): FreelancerProfile => ({
  id: r.id,
  userId: r.user_id,
  name: r.full_name,
  initials: r.initials,
  college: r.college,
  city: r.city,
  role: r.role,
  skills: r.skills ?? [],
  availability: r.availability,
  rating: Number(r.rating),
  completedTasks: r.completed_tasks,
  status: r.status,
  bio: r.bio ?? "",
  email: one(r.profiles)?.email ?? undefined,
  createdAt: r.created_at,
});

const toPod = (r: any): Pod => ({
  id: r.id,
  name: r.name,
  makerId: (r.pod_assignments ?? []).find((a: any) => a.active)?.maker_id ?? null,
  members: (r.pod_members ?? []).map((m: any) => ({ role: m.role, freelancerId: m.freelancer_id })),
  performance: r.performance,
  status: r.status,
  createdAt: r.created_at,
});

const toTask = (r: any): Task => ({
  id: r.id,
  podId: r.pod_id,
  makerId: r.maker_id,
  assigneeId: r.assignee_id,
  title: r.title,
  description: r.description,
  priority: r.priority,
  status: r.status,
  dueDate: r.due_date,
  deliverables: r.deliverables ?? [],
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toKit = (r: any): StarterKit => ({
  id: r.id,
  makerId: r.maker_id,
  status: r.status,
  items: [...(r.starter_kit_items ?? [])]
    .sort((a: any, b: any) => a.step - b.step)
    .map((i: any) => ({ step: i.step, label: i.label, completed: i.completed, completedAt: i.completed_at })),
});

const toShop = (r: any): Shop => ({
  id: r.id,
  makerId: r.maker_id,
  name: r.name,
  slug: r.slug,
  description: r.description,
  bannerUrl: r.banner_url,
  isPublished: r.is_published,
});

const toDoc = (r: any): VerificationDocument => ({
  id: r.id,
  makerId: r.maker_id,
  documentType: r.document_type,
  fileName: r.storage_path ? String(r.storage_path).split("/").pop()!.replace(/^[a-z_]+-\d+-/, "") : r.document_type,
  storagePath: r.storage_path,
  status: r.status,
  reviewerNotes: r.reviewer_notes,
  submittedAt: r.submitted_at,
});

const toLedger = (s: any): LedgerRow => ({
  id: s.id,
  orderId: s.order_id,
  makerId: s.maker_id,
  podId: s.pod_id,
  grossAmount: s.gross_amount,
  makerShare: s.maker_share,
  podShare: s.pod_share,
  platformShare: s.platform_share,
  makerPct: Number(s.maker_pct),
  podPct: Number(s.pod_pct),
  platformPct: Number(s.platform_pct),
  payoutStatus: s.payout_status,
  createdAt: s.created_at,
  orderNumber: one(s.orders)?.order_number ?? "",
  orderStatus: one(s.orders)?.status ?? "placed",
});

const toPayout = (r: any): PayoutTransaction => ({
  id: r.id,
  splitId: r.revenue_split_id,
  recipientType: r.recipient_type,
  recipientId: r.recipient_id,
  amount: r.amount,
  status: r.status,
  reference: r.reference,
  createdAt: r.created_at,
  paidAt: r.paid_at,
});

const PRODUCT_SELECT = "*, product_images(storage_path, sort_order)";

const toReview = (r: any): Review => ({
  id: r.id,
  productId: r.product_id,
  makerId: r.maker_id,
  customerId: r.customer_id,
  customerName: r.customer_name,
  rating: r.rating,
  title: r.title,
  body: r.body,
  createdAt: r.created_at,
});

function toProduct(r: any, reviews: Review[]): Product {
  const rs = reviews.filter((x) => x.productId === r.id);
  const images = [...(r.product_images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order);
  return {
    id: r.id,
    slug: r.slug,
    makerId: r.maker_id,
    categoryId: r.category_id,
    name: r.name,
    shortDescription: r.short_description,
    description: r.description,
    price: r.price,
    compareAtPrice: r.compare_at_price,
    stock: r.stock,
    technique: r.technique,
    materials: r.materials ?? [],
    dimensions: r.dimensions,
    weight: r.weight,
    care: r.care,
    shipsIn: r.ships_in,
    status: r.status,
    featured: r.featured,
    art: r.art ?? [],
    imageUrls: images.map((i: any) => publicImage(i.storage_path)),
    createdAt: r.created_at,
    rating: rs.length ? Math.round((rs.reduce((s, x) => s + x.rating, 0) / rs.length) * 10) / 10 : 0,
    reviewCount: rs.length,
    moderationNote: r.moderation_note ?? null,
  };
}

function toOrder(r: any): Order {
  return {
    id: r.id,
    orderNumber: r.order_number,
    customerId: r.customer_id,
    customerEmail: r.customer_email,
    address: r.shipping_address,
    items: (r.order_items ?? []).map((i: any) => ({
      id: i.id,
      orderId: i.order_id,
      productId: i.product_id,
      makerId: i.maker_id,
      productName: i.product_name,
      productSlug: i.product_slug,
      unitPrice: i.unit_price,
      quantity: i.quantity,
      lineTotal: i.line_total,
      art: i.art,
    })),
    subtotal: r.subtotal,
    discount: r.discount,
    couponCode: r.coupon_code,
    shipping: r.shipping_fee,
    total: r.total,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    paymentRef: r.payments?.[0]?.reference ?? null,
    status: r.status,
    history: [...(r.order_status_history ?? [])]
      .sort((a: any, b: any) => a.created_at.localeCompare(b.created_at))
      .map((h: any) => ({ status: h.status, at: h.created_at, note: h.note ?? undefined })),
    splits: (r.revenue_splits ?? []).map((s: any) => ({
      id: s.id,
      orderId: s.order_id,
      makerId: s.maker_id,
      podId: s.pod_id,
      grossAmount: s.gross_amount,
      makerShare: s.maker_share,
      podShare: s.pod_share,
      platformShare: s.platform_share,
      makerPct: Number(s.maker_pct),
      podPct: Number(s.pod_pct),
      platformPct: Number(s.platform_pct),
      payoutStatus: s.payout_status,
      createdAt: s.created_at,
    })),
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

const ORDER_SELECT = "*, order_items(*), order_status_history(*), revenue_splits(*), payments(reference)";

function check<T>(res: { data: T; error: any }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export class SupabaseRepository implements Repository {
  readonly mode = "supabase" as const;
  private get db() {
    return getSupabase();
  }

  private makersCache: Promise<Maker[]> | null = null;

  async listCategories() {
    const rows = check(await this.db.from("categories").select("*").order("sort_order"));
    return (rows ?? []).map(toCategory);
  }

  listMakers() {
    this.makersCache ??= (async () => {
      const rows = check(
        await this.db.from("maker_profiles").select("*, shops(name)").eq("verification_status", "approved").order("created_at"),
      );
      return (rows ?? []).map(toMaker);
    })();
    return this.makersCache;
  }

  async getMaker(slug: string) {
    const makers = await this.listMakers();
    return makers.find((m) => m.slug === slug) ?? null;
  }

  private async allReviews() {
    const rows = check(await this.db.from("reviews").select("*").order("created_at", { ascending: false }));
    return (rows ?? []).map(toReview);
  }

  async listProducts(filters = {}) {
    const [rows, reviews, makers] = await Promise.all([
      this.db.from("products").select("*, product_images(storage_path, sort_order)").in("status", ["published", "out_of_stock"]),
      this.allReviews(),
      this.listMakers(),
    ]);
    const products = (check(rows) ?? []).map((r: any) => toProduct(r, reviews));
    return applyProductFilters(products, makers, filters);
  }

  async getProduct(slug: string) {
    const row = check(
      await this.db.from("products").select("*, product_images(storage_path, sort_order)").eq("slug", slug).maybeSingle(),
    );
    if (!row) return null;
    const reviews = (check(await this.db.from("reviews").select("*").eq("product_id", (row as any).id)) ?? []).map(toReview);
    return toProduct(row, reviews);
  }

  async listReviews(by: { productId?: string; makerId?: string }) {
    let q = this.db.from("reviews").select("*").order("created_at", { ascending: false });
    if (by.productId) q = q.eq("product_id", by.productId);
    if (by.makerId) q = q.eq("maker_id", by.makerId);
    return (check(await q) ?? []).map(toReview);
  }

  async canReview(userId: string, productId: string) {
    const orders = check(
      await this.db
        .from("orders")
        .select("id, order_items!inner(product_id)")
        .eq("customer_id", userId)
        .eq("status", "delivered")
        .eq("order_items.product_id", productId)
        .limit(1),
    );
    if (!orders?.length) return false;
    const existing = check(
      await this.db.from("reviews").select("id").eq("customer_id", userId).eq("product_id", productId).limit(1),
    );
    return !existing?.length;
  }

  async addReview(userId: string, customerName: string, input: ReviewInput) {
    const product = check(await this.db.from("products").select("maker_id").eq("id", input.productId).single()) as any;
    const row = check(
      await this.db
        .from("reviews")
        .insert({
          product_id: input.productId,
          maker_id: product.maker_id,
          customer_id: userId,
          customer_name: customerName,
          rating: input.rating,
          title: input.title,
          body: input.body,
        })
        .select()
        .single(),
    );
    emitDataChange();
    return toReview(row);
  }

  async placeOrder(_userId: string, input: PlaceOrderInput) {
    const res = check(
      await this.db.rpc("place_order", {
        p_items: input.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
        p_address: input.address,
        p_coupon: input.couponCode ?? null,
        p_payment_method: input.paymentMethod,
      }),
    ) as { order_id: string };
    const order = await this.getOrder(res.order_id);
    emitDataChange();
    return order!;
  }

  async listOrders(userId: string) {
    const rows = check(
      await this.db.from("orders").select(ORDER_SELECT).eq("customer_id", userId).order("created_at", { ascending: false }),
    );
    return (rows ?? []).map(toOrder);
  }

  async getOrder(orderId: string) {
    const row = check(await this.db.from("orders").select(ORDER_SELECT).eq("id", orderId).maybeSingle());
    return row ? toOrder(row) : null;
  }

  async cancelOrder(orderId: string) {
    check(await this.db.rpc("cancel_order", { p_order_id: orderId }));
    emitDataChange();
  }

  async getWishlist(userId: string) {
    const rows = check(await this.db.from("wishlists").select("product_id").eq("user_id", userId).order("created_at", { ascending: false }));
    return (rows ?? []).map((r: any) => r.product_id as string);
  }

  async toggleWishlist(userId: string, productId: string) {
    const existing = check(
      await this.db.from("wishlists").select("product_id").eq("user_id", userId).eq("product_id", productId).maybeSingle(),
    );
    if (existing) {
      check(await this.db.from("wishlists").delete().eq("user_id", userId).eq("product_id", productId));
    } else {
      check(await this.db.from("wishlists").insert({ user_id: userId, product_id: productId }));
    }
    emitDataChange();
    return !existing;
  }

  async listNotifications(userId: string) {
    await this.db.rpc("refresh_deadline_notifications").then(() => undefined, () => undefined);
    const rows = check(
      await this.db.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
    );
    return (rows ?? []).map(
      (n: any): Notification => ({
        id: n.id,
        userId: n.user_id,
        type: n.type,
        title: n.title,
        body: n.body,
        href: n.href ?? undefined,
        read: n.read,
        createdAt: n.created_at,
      }),
    );
  }

  async markNotificationsRead(userId: string) {
    check(await this.db.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false));
    emitDataChange();
  }

  async subscribeNewsletter(email: string) {
    const { error } = await this.db.from("newsletter_subscribers").insert({ email });
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
  }

  async submitLead(lead: LeadInput) {
    check(
      await this.db.from("leads").insert({
        kind: lead.kind,
        full_name: lead.fullName,
        email: lead.email,
        phone: lead.phone,
        city: lead.city,
        detail: lead.detail,
        message: lead.message,
      }),
    );
  }

  // =========================================================================
  // Workspaces
  // =========================================================================
  private changed() {
    this.makersCache = null;
    emitDataChange();
  }

  private async rpc(fn: string, args: Record<string, unknown> = {}) {
    const res = check(await this.db.rpc(fn, args));
    this.changed();
    return res;
  }

  async getMyMaker(userId: string) {
    const row = check(await this.db.from("maker_profiles").select(MAKER_PRIVATE_SELECT).eq("user_id", userId).maybeSingle());
    return row ? toMakerPrivate(row) : null;
  }

  async getMyFreelancer(userId: string) {
    const row = check(await this.db.from("freelancer_profiles").select("*").eq("user_id", userId).maybeSingle());
    return row ? toFreelancer(row) : null;
  }

  async uploadFile(userId: string, kind: UploadKind, file: File, scope?: string) {
    if (file.size > 10 * 1024 * 1024) throw new Error("Please choose a file under 10 MB.");
    const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
    const stamp = Date.now();
    if (kind === "document") {
      const path = `${userId}/${scope ?? "doc"}-${stamp}-${safe}`;
      check(await this.db.storage.from("maker-documents").upload(path, file, { upsert: false }));
      return { url: null, path, name: file.name };
    }
    if (kind === "deliverable") {
      if (!scope) throw new Error("Missing pod for this deliverable");
      const path = `${scope}/${stamp}-${safe}`;
      check(await this.db.storage.from("task-deliverables").upload(path, file, { upsert: false }));
      return { url: null, path, name: file.name };
    }
    if (!file.type.startsWith("image/")) throw new Error("Please choose an image (JPG, PNG or WebP).");
    const path = `${userId}/${kind}/${stamp}-${safe}`;
    check(await this.db.storage.from("product-images").upload(path, file, { upsert: false, contentType: file.type }));
    return { url: publicImage(path), path, name: file.name };
  }

  async getPrivateFileUrl(kind: "document" | "deliverable", path: string) {
    const bucket = kind === "document" ? "maker-documents" : "task-deliverables";
    const { data, error } = await this.db.storage.from(bucket).createSignedUrl(path, 60 * 10);
    if (error) throw new Error(error.message);
    return data.signedUrl;
  }

  // ---- Maker onboarding ----------------------------------------------------
  async saveMakerApplication(userId: string, input: MakerApplicationInput, makerId?: string) {
    const cats = await this.listCategories();
    const cat = cats.find((c) => c.id === input.categoryId) ?? cats[0];
    const fields = {
      full_name: input.fullName,
      craft: input.craft,
      category_id: input.categoryId,
      city: input.city,
      state: input.state,
      years_experience: input.yearsOfExperience,
      business_type: input.businessType,
      short_story: input.shortStory,
      biography: input.biography,
      process: input.process,
      materials: input.materials,
      initials: input.fullName.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase(),
    };
    let id = makerId;
    if (id) {
      check(await this.db.from("maker_profiles").update(fields).eq("id", id));
    } else {
      const row = check(
        await this.db
          .from("maker_profiles")
          .insert({
            ...fields,
            user_id: userId,
            slug: `${slugify(input.fullName)}-${Math.random().toString(36).slice(2, 6)}`,
            portrait_tone: cat?.art.base ?? "#173D32",
            art: cat?.art ?? null,
            verification_status: "draft",
          })
          .select("id")
          .single(),
      ) as any;
      id = row.id as string;
    }
    // Contact details stay private on the user's profile row.
    check(await this.db.from("profiles").update({ phone: input.phone, full_name: input.fullName }).eq("id", userId));
    const shop = check(await this.db.from("shops").select("id").eq("maker_id", id).maybeSingle());
    if (shop) {
      check(await this.db.from("shops").update({ name: input.businessName, description: input.businessDescription }).eq("maker_id", id));
    } else {
      const slug = `${slugify(input.businessName)}-${Math.random().toString(36).slice(2, 6)}`;
      check(await this.db.from("shops").insert({ maker_id: id, name: input.businessName, slug, description: input.businessDescription }));
    }
    this.changed();
    return (await this.getMyMaker(userId))!;
  }

  async addVerificationDocument(makerId: string, doc: { documentType: DocumentType; fileName: string; storagePath: string | null }) {
    const row = check(
      await this.db
        .from("maker_verification")
        .insert({ maker_id: makerId, document_type: doc.documentType, storage_path: doc.storagePath, status: "draft" })
        .select()
        .single(),
    );
    this.changed();
    return { ...toDoc(row), fileName: doc.fileName };
  }

  async removeVerificationDocument(docId: string) {
    const row = check(await this.db.from("maker_verification").select("storage_path").eq("id", docId).maybeSingle()) as any;
    check(await this.db.from("maker_verification").delete().eq("id", docId));
    if (row?.storage_path) await this.db.storage.from("maker-documents").remove([row.storage_path]);
    this.changed();
  }

  async listVerificationDocuments(makerId: string) {
    const rows = check(await this.db.from("maker_verification").select("*").eq("maker_id", makerId).order("submitted_at"));
    return (rows ?? []).map(toDoc);
  }

  async submitMakerApplication(makerId: string) {
    await this.rpc("submit_maker_application", { p_maker_id: makerId });
  }

  // ---- Maker workspace -----------------------------------------------------
  async getShop(makerId: string) {
    const row = check(await this.db.from("shops").select("*").eq("maker_id", makerId).maybeSingle());
    return row ? toShop(row) : null;
  }

  async updateShop(makerId: string, input: ShopInput) {
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.bannerUrl !== undefined) patch.banner_url = input.bannerUrl;
    check(await this.db.from("shops").update(patch).eq("maker_id", makerId));
    this.changed();
  }

  async updateMakerProfile(makerId: string, input: MakerProfileInput) {
    const map: Record<string, string> = {
      fullName: "full_name",
      craft: "craft",
      city: "city",
      state: "state",
      yearsOfExperience: "years_experience",
      shortStory: "short_story",
      biography: "biography",
      heritage: "heritage",
      impact: "impact",
      process: "process",
      materials: "materials",
      avatarUrl: "avatar_url",
    };
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) if (map[k] && v !== undefined) patch[map[k]] = v;
    if (Object.keys(patch).length) check(await this.db.from("maker_profiles").update(patch).eq("id", makerId));
    if (input.phone !== undefined) {
      const { data } = await this.db.auth.getUser();
      if (data.user) check(await this.db.from("profiles").update({ phone: input.phone }).eq("id", data.user.id));
    }
    this.changed();
  }

  async listMakerProducts(makerId: string) {
    const rows = check(await this.db.from("products").select(PRODUCT_SELECT).eq("maker_id", makerId).order("created_at", { ascending: false }));
    const reviews = await this.listReviews({ makerId });
    return (rows ?? []).map((r: any) => toProduct(r, reviews));
  }

  async saveProduct(makerId: string, input: ProductInput, productId?: string) {
    const cats = await this.listCategories();
    const cat = cats.find((c) => c.id === input.categoryId);
    const fields = {
      name: input.name,
      category_id: input.categoryId,
      short_description: input.shortDescription,
      description: input.description,
      price: input.price,
      compare_at_price: input.compareAtPrice || null,
      stock: input.stock,
      technique: input.technique,
      materials: input.materials,
      dimensions: input.dimensions,
      weight: input.weight,
      care: input.care,
      ships_in: input.shipsIn,
      status: input.status,
    };
    let id = productId;
    if (id) {
      check(await this.db.from("products").update(fields).eq("id", id));
    } else {
      const shop = check(await this.db.from("shops").select("id").eq("maker_id", makerId).maybeSingle()) as any;
      const row = check(
        await this.db
          .from("products")
          .insert({
            ...fields,
            maker_id: makerId,
            shop_id: shop?.id ?? null,
            slug: `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`,
            art: cat ? [cat.art] : [],
          })
          .select("id")
          .single(),
      ) as any;
      id = row.id as string;
    }
    check(await this.db.from("product_images").delete().eq("product_id", id));
    if (input.imageUrls.length) {
      check(
        await this.db
          .from("product_images")
          .insert(input.imageUrls.map((url, i) => ({ product_id: id, storage_path: url, alt: input.name, sort_order: i }))),
      );
    }
    this.changed();
    const row = check(await this.db.from("products").select(PRODUCT_SELECT).eq("id", id).single());
    return toProduct(row, []);
  }

  async deleteProduct(productId: string) {
    check(await this.db.from("products").delete().eq("id", productId));
    this.changed();
  }

  async listMakerOrders(makerId: string) {
    const rows = check(
      await this.db
        .from("orders")
        .select(ORDER_SELECT.replace("order_items(*)", "order_items!inner(*)"))
        .eq("order_items.maker_id", makerId)
        .order("created_at", { ascending: false }),
    );
    return (rows ?? []).map(toOrder);
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, note?: string) {
    if (status === "cancelled") return this.cancelOrder(orderId);
    await this.rpc("update_order_status", { p_order_id: orderId, p_status: status, p_note: note ?? null });
  }

  // ---- Money ---------------------------------------------------------------
  async listLedger(filter: LedgerFilter = {}) {
    let q = this.db.from("revenue_splits").select("*, orders(order_number, status)").order("created_at", { ascending: false });
    if (filter.makerId) q = q.eq("maker_id", filter.makerId);
    if (filter.podIds) q = q.in("pod_id", filter.podIds.length ? filter.podIds : ["-"]);
    return (check(await q) ?? []).map(toLedger);
  }

  async listPayouts(filter: LedgerFilter = {}) {
    let q = this.db.from("payout_transactions").select("*").order("created_at", { ascending: false });
    if (filter.makerId) q = q.eq("recipient_type", "maker").eq("recipient_id", filter.makerId);
    if (filter.podIds) q = q.eq("recipient_type", "pod").in("recipient_id", filter.podIds.length ? filter.podIds : ["-"]);
    return (check(await q) ?? []).map(toPayout);
  }

  async simulatePayout(splitId: string, status: PayoutStatus) {
    await this.rpc("simulate_payout", { p_split_id: splitId, p_status: status });
  }

  // ---- Pods, tasks, kits ---------------------------------------------------
  async listPods(filter: { makerId?: string; freelancerId?: string } = {}) {
    const rows = check(await this.db.from("pods").select("*, pod_members(role, freelancer_id), pod_assignments(maker_id, active)").order("created_at"));
    return (rows ?? [])
      .map(toPod)
      .filter(
        (p: Pod) =>
          (filter.makerId ? p.makerId === filter.makerId : true) &&
          (filter.freelancerId ? p.members.some((m) => m.freelancerId === filter.freelancerId) : true),
      );
  }

  async listFreelancers() {
    const rows = check(await this.db.from("freelancer_profiles").select("*, profiles(email)").order("created_at"));
    return (rows ?? []).map(toFreelancer);
  }

  async listTasks(filter: { podIds?: string[]; makerId?: string } = {}) {
    let q = this.db.from("tasks").select("*").order("due_date", { ascending: true, nullsFirst: false });
    if (filter.podIds) q = q.in("pod_id", filter.podIds.length ? filter.podIds : ["-"]);
    if (filter.makerId) q = q.eq("maker_id", filter.makerId);
    return (check(await q) ?? []).map(toTask);
  }

  async saveTask(input: TaskInput, taskId?: string) {
    const fields = {
      pod_id: input.podId,
      maker_id: input.makerId,
      assignee_id: input.assigneeId,
      title: input.title,
      description: input.description,
      priority: input.priority,
      due_date: input.dueDate,
    };
    const { data } = await this.db.auth.getUser();
    const row = taskId
      ? check(await this.db.from("tasks").update(fields).eq("id", taskId).select().single())
      : check(await this.db.from("tasks").insert({ ...fields, created_by: data.user?.id ?? null }).select().single());
    this.changed();
    return toTask(row);
  }

  async updateTaskStatus(taskId: string, status: TaskStatus) {
    check(await this.db.from("tasks").update({ status }).eq("id", taskId));
    this.changed();
  }

  async addDeliverable(taskId: string, d: Omit<Deliverable, "id" | "addedAt">) {
    const row = check(await this.db.from("tasks").select("deliverables").eq("id", taskId).single()) as any;
    const next = [...(row.deliverables ?? []), { ...d, id: `dl_${Date.now().toString(36)}`, addedAt: new Date().toISOString() }];
    check(await this.db.from("tasks").update({ deliverables: next }).eq("id", taskId));
    this.changed();
  }

  async listTaskComments(taskId: string) {
    const rows = check(await this.db.from("task_comments").select("*").eq("task_id", taskId).order("created_at"));
    return (rows ?? []).map(
      (r: any): TaskComment => ({ id: r.id, taskId: r.task_id, authorName: r.author_name, body: r.body, createdAt: r.created_at }),
    );
  }

  async addTaskComment(taskId: string, authorName: string, body: string) {
    const { data } = await this.db.auth.getUser();
    check(await this.db.from("task_comments").insert({ task_id: taskId, author_id: data.user?.id, author_name: authorName, body }));
    this.changed();
  }

  async getStarterKit(makerId: string) {
    const row = check(await this.db.from("starter_kits").select("*, starter_kit_items(*)").eq("maker_id", makerId).maybeSingle());
    return row ? toKit(row) : null;
  }

  async listStarterKits() {
    const rows = check(await this.db.from("starter_kits").select("*, starter_kit_items(*)"));
    return (rows ?? []).map(toKit);
  }

  async setStarterKitItem(kitId: string, step: number, completed: boolean) {
    check(await this.db.from("starter_kit_items").update({ completed }).eq("kit_id", kitId).eq("step", step));
    this.changed();
  }

  // ---- Freelancer onboarding -----------------------------------------------
  async saveFreelancerApplication(userId: string, _email: string, input: FreelancerApplicationInput, freelancerId?: string) {
    const fields = {
      full_name: input.fullName,
      initials: input.fullName.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase(),
      college: input.college,
      city: input.city,
      role: input.role,
      skills: input.skills,
      availability: input.availability,
      bio: input.bio,
    };
    const row = freelancerId
      ? check(await this.db.from("freelancer_profiles").update(fields).eq("id", freelancerId).select().single())
      : check(await this.db.from("freelancer_profiles").insert({ ...fields, user_id: userId, status: "applied" }).select().single());
    this.changed();
    return toFreelancer(row);
  }

  async completeFreelancerOnboarding() {
    await this.rpc("complete_freelancer_onboarding");
  }

  // ---- Admin ---------------------------------------------------------------
  async listAllMakers() {
    const rows = check(await this.db.from("maker_profiles").select(MAKER_PRIVATE_SELECT).order("created_at", { ascending: false }));
    return (rows ?? []).map(toMakerPrivate);
  }

  async reviewMakerApplication(makerId: string, decision: Extract<VerificationStatus, "under_review" | "approved" | "rejected" | "resubmission_required">, notes?: string) {
    await this.rpc("review_maker_application", { p_maker_id: makerId, p_decision: decision, p_notes: notes ?? null });
  }

  async listAllProducts() {
    const rows = check(await this.db.from("products").select(PRODUCT_SELECT).order("created_at", { ascending: false }));
    const reviews = await this.allReviews();
    return (rows ?? []).map((r: any) => toProduct(r, reviews));
  }

  async moderateProduct(productId: string, decision: "approve" | "reject" | "remove", note?: string) {
    await this.rpc("moderate_product", { p_product_id: productId, p_decision: decision, p_note: note ?? null });
  }

  async listAllOrders() {
    const rows = check(await this.db.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }));
    return (rows ?? []).map(toOrder);
  }

  async reviewFreelancer(freelancerId: string, decision: "approve" | "reject") {
    await this.rpc("review_freelancer", { p_freelancer_id: freelancerId, p_decision: decision });
  }

  async createPod(name: string, members: Partial<Record<FreelancerRole, string>>, makerId?: string | null) {
    const id = (await this.rpc("create_pod", {
      p_name: name,
      p_store: members.store_ops ?? null,
      p_content: members.content_reach ?? null,
      p_finance: members.finance_pricing ?? null,
      p_maker_id: makerId ?? null,
    })) as string;
    return (await this.listPods()).find((p) => p.id === id)!;
  }

  async setPodMember(podId: string, role: FreelancerRole, freelancerId: string) {
    await this.rpc("set_pod_member", { p_pod_id: podId, p_role: role, p_freelancer_id: freelancerId });
  }

  async assignPodToMaker(podId: string, makerId: string) {
    await this.rpc("assign_pod_to_maker", { p_pod_id: podId, p_maker_id: makerId });
  }

  async autoAssignPod(makerId: string) {
    const id = (await this.rpc("auto_assign_pod", { p_maker_id: makerId })) as string;
    return (await this.listPods()).find((p) => p.id === id)!;
  }
}
