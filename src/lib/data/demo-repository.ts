"use client";

/**
 * Local demo backend. Persists to localStorage so orders, products, pods, tasks,
 * verification decisions and payouts survive a refresh. Nothing leaves the browser.
 * Mirrors the rules enforced in Postgres (see supabase/migrations) so the demo
 * behaves like the live product.
 */
import {
  categories as seedCategories,
  makers as seedMakers,
  products as seedProducts,
  reviews as seedReviews,
  seedOrders,
  pods as seedPods,
  tasks as seedTasks,
  freelancers as seedFreelancers,
  makerApplications,
  verificationDocuments,
  seedStarterKits,
  DEMO_CUSTOMER_ID,
} from "@/lib/seed";
import type {
  FreelancerProfile,
  LedgerRow,
  MakerWithPrivate,
  Notification,
  Order,
  OrderStatus,
  PayoutTransaction,
  Pod,
  Product,
  Review,
  Shop,
  StarterKit,
  Task,
  TaskComment,
  VerificationDocument,
} from "@/lib/types";
import { businessRules } from "@/lib/config/business";
import { calculateTotals } from "@/lib/services/pricing";
import { splitOrderByMaker } from "@/lib/services/revenue-split";
import { getPaymentProvider } from "@/lib/services/payments";
import { matchPod } from "@/lib/services/workspace";
import { roleLabel, roleOrder } from "@/lib/workspace/labels";
import { slugify, uid } from "@/lib/utils";
import {
  applyProductFilters,
  withRatings,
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

const KEY = "swakriti:demo-db:v3";
const DEMO_ADMIN_ID = "demo_admin";

type DemoNotification = Notification & { userId: string };

interface DemoDB {
  makers: MakerWithPrivate[];
  shops: Shop[];
  products: Product[];
  docs: VerificationDocument[];
  freelancers: FreelancerProfile[];
  pods: Pod[];
  tasks: Task[];
  comments: TaskComment[];
  kits: StarterKit[];
  payouts: PayoutTransaction[];
  orders: Order[];
  reviews: Review[];
  wishlists: Record<string, string[]>;
  notifications: DemoNotification[];
  newsletter: string[];
  leads: (LeadInput & { id: string; createdAt: string })[];
}

const now = () => new Date().toISOString();

function freshDB(): DemoDB {
  const approved = seedMakers.map((m) => ({ ...m, email: null, phone: null, businessType: "Sole proprietor", submittedAt: m.joinedAt }));
  const payouts: PayoutTransaction[] = seedOrders.flatMap((o) =>
    o.splits
      .filter((s) => s.payoutStatus === "paid")
      .flatMap((s) => [
        { id: `po_${s.id}_m`, splitId: s.id, recipientType: "maker" as const, recipientId: s.makerId, amount: s.makerShare, status: "paid" as const, reference: `SIM-${s.id.slice(-6).toUpperCase()}`, createdAt: s.createdAt, paidAt: s.createdAt },
        ...(s.podId
          ? [{ id: `po_${s.id}_p`, splitId: s.id, recipientType: "pod" as const, recipientId: s.podId, amount: s.podShare, status: "paid" as const, reference: `SIM-${s.id.slice(-6).toUpperCase()}P`, createdAt: s.createdAt, paidAt: s.createdAt }]
          : []),
      ]),
  );
  return {
    makers: [...approved, ...makerApplications],
    shops: seedMakers.map((m) => ({
      id: `shop_${m.id.slice(3)}`,
      makerId: m.id,
      name: m.businessName,
      slug: m.slug,
      description: m.shortStory,
      bannerUrl: null,
      isPublished: true,
    })),
    products: seedProducts,
    docs: verificationDocuments,
    freelancers: seedFreelancers,
    pods: seedPods,
    tasks: seedTasks,
    comments: [
      { id: "tc_01", taskId: "tk_07", authorName: "Nisha Patel", body: "Love draft 2. Can we open on the lamp instead of the cushion?", createdAt: "2026-11-27T14:00:00.000Z" },
      { id: "tc_02", taskId: "tk_07", authorName: "Aditya Nair", body: "Sure, re-cutting tonight.", createdAt: "2026-11-27T15:10:00.000Z" },
      { id: "tc_03", taskId: "tk_02", authorName: "Ananya Desai", body: "New glaze rates push cost up 8%. Suggest ₹1,450 instead of ₹1,350.", createdAt: "2026-11-26T11:00:00.000Z" },
    ],
    kits: seedStarterKits(seedMakers.map((m) => m.id)),
    payouts,
    orders: seedOrders,
    reviews: [],
    wishlists: { [DEMO_CUSTOMER_ID]: ["pr_gond_tree", "pr_temple_necklace", "pr_macrame_lamp"] },
    notifications: [
      { id: "nt_seed_1", userId: DEMO_CUSTOMER_ID, type: "order", title: "Your order SWK-2611222 has shipped", body: "Imran's carved jewellery box is on its way.", href: "/orders/ord_demo_04", read: false, createdAt: "2026-11-20T10:00:00.000Z" },
      { id: "nt_seed_2", userId: DEMO_CUSTOMER_ID, type: "system", title: "New maker: Shivanna Gowda", body: "Channapatna lacquerware is now on Swakriti.", href: "/makers/shivanna-gowda", read: false, createdAt: "2026-11-18T10:00:00.000Z" },
      { id: "nt_seed_3", userId: "demo_maker", type: "task", title: "Festive campaign reel is ready for review", body: "Aditya uploaded draft 2.", href: "/maker/tasks", read: false, createdAt: "2026-11-27T12:00:00.000Z" },
      { id: "nt_seed_4", userId: DEMO_ADMIN_ID, type: "verification", title: "New maker application", body: "Tenzin Dolma (Thangka painting) submitted documents.", href: "/admin/makers", read: false, createdAt: "2026-11-27T10:00:00.000Z" },
      { id: "nt_seed_5", userId: "demo_freelancer", type: "task", title: "New task: Update stock after kiln batch", body: "Pod Neel · Ramesh Prajapati", href: "/freelancer/tasks", read: true, createdAt: "2026-11-20T10:00:00.000Z" },
    ],
    newsletter: [],
    leads: [],
  };
}

let cache: DemoDB | null = null;

function load(): DemoDB {
  if (cache) return cache;
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    cache = raw ? { ...freshDB(), ...JSON.parse(raw) } : freshDB();
  } catch {
    cache = freshDB();
  }
  return cache!;
}

function save(db: DemoDB) {
  cache = db;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // storage full or blocked: keep working in memory
  }
  emitDataChange();
}

export function resetDemoData() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem("swakriti:demo-db:v1");
    window.localStorage.removeItem("swakriti:demo-db:v2");
  } catch {}
  cache = null;
  emitDataChange();
}

const delay = <T,>(v: T, ms = 120) => new Promise<T>((r) => setTimeout(() => r(v), ms));

function note(db: DemoDB, userId: string | null | undefined, n: Omit<DemoNotification, "id" | "userId" | "read" | "createdAt">) {
  if (!userId) return;
  db.notifications = [{ ...n, id: uid("nt"), userId, read: false, createdAt: now() }, ...db.notifications];
}

/** Products with stock-driven status and live ratings. */
function liveProducts(db = load()) {
  return withRatings(
    db.products.map((p) => ({
      ...p,
      status: p.stock <= 0 && p.status === "published" ? "out_of_stock" : p.stock > 0 && p.status === "out_of_stock" ? "published" : p.status,
    })),
    [...seedReviews, ...db.reviews],
  );
}

const approvedMakers = (db = load()) => db.makers.filter((m) => m.verificationStatus === "approved");

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: "confirmed",
  confirmed: "processing",
  processing: "shipped",
  shipped: "delivered",
};

/** Read a File into a downscaled JPEG data URL so it fits in localStorage. */
async function toDataUrl(file: File, max = 900): Promise<string> {
  const dataUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Couldn't read that file"));
    r.readAsDataURL(file);
  });
  if (!file.type.startsWith("image/")) return dataUrl;
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("That image couldn't be opened"));
    i.src = dataUrl;
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

export class DemoRepository implements Repository {
  readonly mode = "demo" as const;

  // -------------------------------------------------------------------------
  // Marketplace
  // -------------------------------------------------------------------------
  async listCategories() {
    return delay(seedCategories);
  }

  async listMakers() {
    return delay(approvedMakers());
  }

  async getMaker(slug: string) {
    return delay(approvedMakers().find((m) => m.slug === slug) ?? null);
  }

  async listProducts(filters = {}) {
    const db = load();
    const live = new Set(approvedMakers(db).map((m) => m.id));
    return delay(applyProductFilters(liveProducts(db).filter((p) => live.has(p.makerId)), approvedMakers(db), filters));
  }

  async getProduct(slug: string) {
    const p = liveProducts().find((x) => x.slug === slug);
    return delay(p && (p.status === "published" || p.status === "out_of_stock") ? p : null);
  }

  async listReviews(by: { productId?: string; makerId?: string }) {
    const all = [...load().reviews, ...seedReviews];
    return delay(
      all
        .filter((r) => (by.productId ? r.productId === by.productId : true) && (by.makerId ? r.makerId === by.makerId : true))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  async canReview(userId: string, productId: string) {
    const db = load();
    const delivered = db.orders.some(
      (o) => o.customerId === userId && o.status === "delivered" && o.items.some((i) => i.productId === productId),
    );
    const already = db.reviews.some((r) => r.customerId === userId && r.productId === productId);
    return delivered && !already;
  }

  async addReview(userId: string, customerName: string, input: ReviewInput) {
    if (!(await this.canReview(userId, input.productId))) {
      throw new Error("You can review a product once it has been delivered to you.");
    }
    const db = load();
    const product = db.products.find((p) => p.id === input.productId)!;
    const review: Review = {
      id: uid("rv"),
      productId: input.productId,
      makerId: product.makerId,
      customerId: userId,
      customerName,
      rating: input.rating,
      title: input.title,
      body: input.body,
      createdAt: now(),
    };
    save({ ...db, reviews: [review, ...db.reviews] });
    return review;
  }

  async placeOrder(userId: string, input: PlaceOrderInput) {
    if (!input.items.length) throw new Error("Your cart is empty");
    const db = structuredClone(load());
    const products = liveProducts(db);
    const orderId = uid("ord");
    const orderNumber = `SWK-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    const items = input.items.map((line, i) => {
      const p = products.find((x) => x.id === line.productId);
      if (!p || p.status !== "published") throw new Error("A product in your cart is no longer available");
      if (p.stock < line.quantity) throw new Error(`Only ${p.stock} left of ${p.name}`);
      return {
        id: `${orderId}_i${i + 1}`,
        orderId,
        productId: p.id,
        makerId: p.makerId,
        productName: p.name,
        productSlug: p.slug,
        unitPrice: p.price,
        quantity: line.quantity,
        lineTotal: p.price * line.quantity,
        art: p.art[0],
      };
    });

    const totals = calculateTotals(
      items.reduce((s, i) => s + i.lineTotal, 0),
      input.couponCode,
    );
    const payment =
      input.paymentMethod === "razorpay"
        ? { status: "pending" as const, reference: null }
        : await getPaymentProvider(input.paymentMethod).pay(totals.total, orderNumber);
    const ts = now();

    const splits = splitOrderByMaker(items, totals.discount).map((s) => ({
      id: uid("txn"),
      orderId,
      makerId: s.makerId,
      podId: db.pods.find((p) => p.makerId === s.makerId && p.status !== "paused")?.id ?? null,
      grossAmount: s.grossAmount,
      makerShare: s.makerShare,
      podShare: s.podShare,
      platformShare: s.platformShare,
      makerPct: s.makerPct,
      podPct: s.podPct,
      platformPct: s.platformPct,
      payoutStatus: "pending" as const,
      createdAt: ts,
    }));

    const order: Order = {
      id: orderId,
      orderNumber,
      customerId: userId,
      customerEmail: input.address.email,
      address: input.address,
      items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      couponCode: totals.couponCode,
      shipping: totals.shipping,
      total: totals.total,
      paymentMethod: input.paymentMethod,
      paymentStatus: payment.status,
      paymentRef: payment.reference,
      status: "placed",
      history: [{ status: "placed", at: ts }],
      splits,
      createdAt: ts,
      isDemo: true,
    };

    db.products = db.products.map((p) => {
      const line = items.find((i) => i.productId === p.id);
      return line ? { ...p, stock: p.stock - line.quantity } : p;
    });
    db.orders = [order, ...db.orders];
    note(db, userId, { type: "order", title: `Order placed: ${orderNumber}`, body: "Thank you for supporting independent makers.", href: `/orders/${orderId}` });
    for (const s of splits) {
      const m = db.makers.find((x) => x.id === s.makerId);
      note(db, m?.userId, { type: "order", title: `New order ${orderNumber}`, body: "You have a new order to fulfil.", href: "/maker/orders" });
    }
    save(db);
    return order;
  }

  async listOrders(userId: string) {
    return delay(load().orders.filter((o) => o.customerId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  async getOrder(orderId: string) {
    return delay(load().orders.find((o) => o.id === orderId) ?? null);
  }

  /** Demo mode: mark an order paid after a verified Razorpay TEST payment or a simulated UPI scan. */
  async confirmDemoPayment(orderId: string, reference: string) {
    const db = structuredClone(load());
    db.orders = db.orders.map((o) => (o.id === orderId ? { ...o, paymentStatus: "paid" as const, paymentRef: reference } : o));
    save(db);
  }

  async cancelOrder(orderId: string) {
    const db = structuredClone(load());
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error("Order not found");
    if (!["placed", "confirmed"].includes(order.status)) throw new Error("This order can no longer be cancelled");
    db.products = db.products.map((p) => {
      const line = order.items.find((i) => i.productId === p.id);
      return line ? { ...p, stock: p.stock + line.quantity } : p;
    });
    const updated: Order = {
      ...order,
      status: "cancelled",
      paymentStatus: order.paymentStatus === "paid" ? "refunded" : "failed",
      history: [...order.history, { status: "cancelled", at: now(), note: "Cancelled by customer" }],
      splits: order.splits.map((s) => ({ ...s, payoutStatus: "failed" })),
    };
    db.orders = db.orders.map((o) => (o.id === orderId ? updated : o));
    save(db);
  }

  async simulateNextStatus(orderId: string) {
    const order = load().orders.find((o) => o.id === orderId);
    const next = order && nextStatus[order.status];
    if (next) await this.updateOrderStatus(orderId, next, "Simulated update (demo)");
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, noteText?: string) {
    const db = structuredClone(load());
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error("Order not found");
    if (order.status === "cancelled") throw new Error("This order was cancelled");
    if (status === "cancelled") {
      await this.cancelOrder(orderId);
      return;
    }
    const updated: Order = {
      ...order,
      status,
      paymentStatus: status === "delivered" && order.paymentMethod === "cod" ? "paid" : order.paymentStatus,
      history: [...order.history, { status, at: now(), note: noteText }],
    };
    db.orders = db.orders.map((o) => (o.id === orderId ? updated : o));
    note(db, order.customerId, {
      type: "order",
      title: `Order ${order.orderNumber} is ${status}`,
      body: status === "delivered" ? "You can now review what you bought." : "Track it any time from your orders.",
      href: `/orders/${order.id}`,
    });
    save(db);
  }

  async getWishlist(userId: string) {
    return delay(load().wishlists[userId] ?? [], 40);
  }

  async toggleWishlist(userId: string, productId: string) {
    const db = load();
    const cur = db.wishlists[userId] ?? [];
    const has = cur.includes(productId);
    save({ ...db, wishlists: { ...db.wishlists, [userId]: has ? cur.filter((x) => x !== productId) : [productId, ...cur] } });
    return !has;
  }

  async listNotifications(userId: string) {
    const db = load();
    const stored = db.notifications.filter((n) => n.userId === userId);
    // Deadline reminders are derived from tasks (Supabase does the same in SQL).
    const me = db.freelancers.find((f) => f.userId === userId);
    const days = businessRules.deadlineReminderDays;
    const due: DemoNotification[] = me
      ? db.tasks
          .filter((t) => t.assigneeId === me.id && t.status !== "completed" && t.dueDate)
          .filter((t) => new Date(`${t.dueDate}T23:59:59`).getTime() - Date.now() <= days * 864e5)
          .filter((t) => !stored.some((n) => n.id === `nt_due_${t.id}`))
          .map((t) => ({
            id: `nt_due_${t.id}`,
            userId,
            type: "deadline" as const,
            title: `Due ${new Date(`${t.dueDate}T23:59:59`) < new Date() ? "date passed" : "soon"}: ${t.title}`,
            body: `Deadline ${new Date(`${t.dueDate}T10:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
            href: "/freelancer/tasks",
            read: false,
            createdAt: now(),
          }))
      : [];
    return delay([...due, ...stored].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), 40);
  }

  async markNotificationsRead(userId: string) {
    const db = load();
    const derived = (await this.listNotifications(userId)).filter((n) => n.id.startsWith("nt_due_") && !db.notifications.some((x) => x.id === n.id));
    save({
      ...db,
      notifications: [...derived.map((n) => ({ ...n, userId })), ...db.notifications].map((n) => (n.userId === userId ? { ...n, read: true } : n)),
    });
  }

  async subscribeNewsletter(email: string) {
    const db = load();
    if (!db.newsletter.includes(email)) save({ ...db, newsletter: [...db.newsletter, email] });
  }

  async submitLead(lead: LeadInput) {
    const db = load();
    save({ ...db, leads: [...db.leads, { ...lead, id: uid("lead"), createdAt: now() }] });
  }

  // -------------------------------------------------------------------------
  // Workspace identity & files
  // -------------------------------------------------------------------------
  async getMyMaker(userId: string) {
    return delay(load().makers.find((m) => m.userId === userId) ?? null, 60);
  }

  async getMyFreelancer(userId: string) {
    return delay(load().freelancers.find((f) => f.userId === userId) ?? null, 60);
  }

  async uploadFile(_userId: string, kind: UploadKind, file: File) {
    if (file.size > 10 * 1024 * 1024) throw new Error("Please choose a file under 10 MB.");
    // Demo: images are kept as small data URLs; private documents are never stored, only their name.
    if (kind === "document" || kind === "deliverable") return { url: null, path: null, name: file.name };
    if (!file.type.startsWith("image/")) throw new Error("Please choose an image (JPG, PNG or WebP).");
    return { url: await toDataUrl(file, kind === "banner" ? 1400 : 900), path: null, name: file.name };
  }

  async getPrivateFileUrl() {
    return null;
  }

  // -------------------------------------------------------------------------
  // Maker onboarding & verification
  // -------------------------------------------------------------------------
  async saveMakerApplication(userId: string, input: MakerApplicationInput, makerId?: string) {
    const db = structuredClone(load());
    const cat = seedCategories.find((c) => c.id === input.categoryId) ?? seedCategories[0];
    const existing = makerId ? db.makers.find((m) => m.id === makerId) : db.makers.find((m) => m.userId === userId);
    if (existing && existing.userId !== userId) throw new Error("Not allowed");
    const initials = input.fullName.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
    const base: MakerWithPrivate = existing ?? {
      id: uid("mk"),
      slug: `${slugify(input.fullName)}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      verificationStatus: "draft",
      verifiedAt: null,
      heritage: "",
      impact: "",
      portraitTone: cat.art.base,
      joinedAt: now(),
      featured: false,
    } as MakerWithPrivate;
    const maker: MakerWithPrivate = {
      ...base,
      name: input.fullName,
      businessName: input.businessName,
      craft: input.craft,
      categoryId: input.categoryId,
      city: input.city,
      state: input.state,
      yearsOfExperience: input.yearsOfExperience,
      shortStory: input.shortStory,
      biography: input.biography,
      process: input.process,
      materials: input.materials,
      initials,
      art: base.art ?? cat.art,
      phone: input.phone,
      businessType: input.businessType,
    };
    db.makers = existing ? db.makers.map((m) => (m.id === maker.id ? maker : m)) : [...db.makers, maker];
    const shop = db.shops.find((s) => s.makerId === maker.id);
    if (shop) shop.name = input.businessName;
    if (shop) shop.description = input.businessDescription;
    else db.shops.push({ id: uid("shop"), makerId: maker.id, name: input.businessName, slug: maker.slug, description: input.businessDescription, bannerUrl: null, isPublished: false });
    save(db);
    return maker;
  }

  async addVerificationDocument(makerId: string, doc: { documentType: VerificationDocument["documentType"]; fileName: string; storagePath: string | null }) {
    const db = structuredClone(load());
    const d: VerificationDocument = { id: uid("doc"), makerId, ...doc, status: "draft", reviewerNotes: null, submittedAt: now() };
    db.docs.push(d);
    save(db);
    return d;
  }

  async removeVerificationDocument(docId: string) {
    const db = load();
    save({ ...db, docs: db.docs.filter((d) => d.id !== docId) });
  }

  async listVerificationDocuments(makerId: string) {
    return delay(load().docs.filter((d) => d.makerId === makerId));
  }

  async submitMakerApplication(makerId: string) {
    const db = structuredClone(load());
    const m = db.makers.find((x) => x.id === makerId);
    if (!m) throw new Error("Application not found");
    if (!["draft", "resubmission_required", "rejected"].includes(m.verificationStatus)) throw new Error("This application is already with our team");
    const docs = db.docs.filter((d) => d.makerId === makerId);
    if (!docs.some((d) => d.documentType === "identity")) throw new Error("Please add an identity document before submitting.");
    m.verificationStatus = "submitted";
    m.submittedAt = now();
    db.docs = db.docs.map((d) => (d.makerId === makerId ? { ...d, status: "submitted", submittedAt: now() } : d));
    note(db, DEMO_ADMIN_ID, { type: "verification", title: "New maker application", body: `${m.name} (${m.craft}) submitted documents.`, href: `/admin/makers/${m.id}` });
    save(db);
  }

  // -------------------------------------------------------------------------
  // Maker workspace
  // -------------------------------------------------------------------------
  async getShop(makerId: string) {
    return delay(load().shops.find((s) => s.makerId === makerId) ?? null, 60);
  }

  async updateShop(makerId: string, input: ShopInput) {
    const db = load();
    save({ ...db, shops: db.shops.map((s) => (s.makerId === makerId ? { ...s, ...input } : s)) });
  }

  async updateMakerProfile(makerId: string, input: MakerProfileInput) {
    const db = load();
    const { fullName, ...rest } = input;
    save({
      ...db,
      makers: db.makers.map((m) => (m.id === makerId ? { ...m, ...rest, ...(fullName ? { name: fullName } : {}) } : m)),
    });
  }

  async listMakerProducts(makerId: string) {
    return delay(liveProducts().filter((p) => p.makerId === makerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  async saveProduct(makerId: string, input: ProductInput, productId?: string) {
    const db = structuredClone(load());
    const maker = db.makers.find((m) => m.id === makerId);
    if (maker?.verificationStatus !== "approved") throw new Error("Products can be added once your maker profile is verified.");
    const existing = productId ? db.products.find((p) => p.id === productId) : undefined;
    // Makers can't self-publish: a new or draft product goes to review; a live product stays live.
    const allowed = existing && (existing.status === "published" || existing.status === "out_of_stock")
      ? ["published", "out_of_stock", "draft"]
      : ["draft", "pending_review"];
    if (!allowed.includes(input.status)) throw new Error("That status isn't available. Submit the product for review instead.");
    const cat = seedCategories.find((c) => c.id === input.categoryId) ?? seedCategories[0];
    const { imageUrls, ...fields } = input;
    const product: Product = {
      ...(existing ?? {
        id: uid("pr"),
        slug: `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`,
        makerId,
        featured: false,
        createdAt: now(),
        rating: 0,
        reviewCount: 0,
      }),
      ...fields,
      compareAtPrice: input.compareAtPrice || null,
      art: existing?.art?.length ? existing.art : [cat.art],
      imageUrls,
      moderationNote: existing?.moderationNote ?? null,
    } as Product;
    db.products = existing ? db.products.map((p) => (p.id === product.id ? product : p)) : [product, ...db.products];
    if (input.status === "pending_review" && existing?.status !== "pending_review") {
      note(db, DEMO_ADMIN_ID, { type: "product", title: "Product waiting for review", body: `${product.name} by ${maker.name}`, href: "/admin/products" });
    }
    save(db);
    return product;
  }

  async deleteProduct(productId: string) {
    const db = load();
    save({ ...db, products: db.products.filter((p) => p.id !== productId) });
  }

  async listMakerOrders(makerId: string) {
    return delay(
      load()
        .orders.filter((o) => o.items.some((i) => i.makerId === makerId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  // -------------------------------------------------------------------------
  // Money
  // -------------------------------------------------------------------------
  async listLedger(filter: LedgerFilter = {}) {
    const rows: LedgerRow[] = load().orders.flatMap((o) =>
      o.splits.map((s) => ({ ...s, orderNumber: o.orderNumber, orderStatus: o.status })),
    );
    return delay(
      rows
        .filter((r) => (filter.makerId ? r.makerId === filter.makerId : true) && (filter.podIds ? !!r.podId && filter.podIds.includes(r.podId) : true))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  async listPayouts(filter: LedgerFilter = {}) {
    return delay(
      load()
        .payouts.filter(
          (p) =>
            (filter.makerId ? p.recipientType === "maker" && p.recipientId === filter.makerId : true) &&
            (filter.podIds ? p.recipientType === "pod" && filter.podIds.includes(p.recipientId) : true),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  async simulatePayout(splitId: string, status: PayoutTransaction["status"]) {
    const db = structuredClone(load());
    const order = db.orders.find((o) => o.splits.some((s) => s.id === splitId));
    const split = order?.splits.find((s) => s.id === splitId);
    if (!order || !split) throw new Error("Transaction not found");
    if (split.payoutStatus === "failed" && order.status === "cancelled") throw new Error("This order was cancelled, so there is nothing to pay out.");
    split.payoutStatus = status;
    const ts = now();
    const ref = () => `SIM-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    db.payouts.unshift({ id: uid("po"), splitId, recipientType: "maker", recipientId: split.makerId, amount: split.makerShare, status, reference: ref(), createdAt: ts, paidAt: status === "paid" ? ts : null });
    if (split.podId) db.payouts.unshift({ id: uid("po"), splitId, recipientType: "pod", recipientId: split.podId, amount: split.podShare, status, reference: ref(), createdAt: ts, paidAt: status === "paid" ? ts : null });
    if (status === "paid") {
      const m = db.makers.find((x) => x.id === split.makerId);
      note(db, m?.userId, { type: "system", title: "Payout marked paid (simulated)", body: `₹${split.makerShare.toLocaleString("en-IN")} for order ${order.orderNumber}. No real money moves in the demo.`, href: "/maker/earnings" });
    }
    save(db);
  }

  // -------------------------------------------------------------------------
  // Pods, tasks, starter kits
  // -------------------------------------------------------------------------
  async listPods(filter: { makerId?: string; freelancerId?: string } = {}) {
    return delay(
      load().pods.filter(
        (p) => (filter.makerId ? p.makerId === filter.makerId : true) && (filter.freelancerId ? p.members.some((m) => m.freelancerId === filter.freelancerId) : true),
      ),
    );
  }

  async listFreelancers() {
    return delay(load().freelancers);
  }

  async listTasks(filter: { podIds?: string[]; makerId?: string } = {}) {
    return delay(
      load()
        .tasks.filter((t) => (filter.podIds ? filter.podIds.includes(t.podId) : true) && (filter.makerId ? t.makerId === filter.makerId : true))
        .sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9")),
    );
  }

  async saveTask(input: TaskInput, taskId?: string) {
    const db = structuredClone(load());
    const existing = taskId ? db.tasks.find((t) => t.id === taskId) : undefined;
    const task: Task = existing
      ? { ...existing, ...input, updatedAt: now() }
      : { id: uid("tk"), ...input, status: "todo", deliverables: [], createdAt: now(), updatedAt: now() };
    db.tasks = existing ? db.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...db.tasks];
    if (task.assigneeId && task.assigneeId !== existing?.assigneeId) {
      const f = db.freelancers.find((x) => x.id === task.assigneeId);
      const pod = db.pods.find((p) => p.id === task.podId);
      note(db, f?.userId, { type: "task", title: `New task: ${task.title}`, body: pod?.name ?? "", href: "/freelancer/tasks" });
    }
    save(db);
    return task;
  }

  async updateTaskStatus(taskId: string, status: Task["status"]) {
    const db = structuredClone(load());
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) throw new Error("Task not found");
    const was = t.status;
    t.status = status;
    t.updatedAt = now();
    if (status === "completed" && was !== "completed" && t.assigneeId) {
      const f = db.freelancers.find((x) => x.id === t.assigneeId);
      if (f) f.completedTasks += 1;
    }
    if (status === "in_review" && was !== "in_review") {
      const m = db.makers.find((x) => x.id === t.makerId);
      note(db, m?.userId, { type: "task", title: `${t.title} is ready for review`, body: "Your pod moved this task to review.", href: "/maker/tasks" });
    }
    save(db);
  }

  async addDeliverable(taskId: string, d: Omit<Task["deliverables"][number], "id" | "addedAt">) {
    const db = structuredClone(load());
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) throw new Error("Task not found");
    t.deliverables.push({ ...d, id: uid("dl"), addedAt: now() });
    t.updatedAt = now();
    save(db);
  }

  async listTaskComments(taskId: string) {
    return delay(load().comments.filter((c) => c.taskId === taskId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)), 40);
  }

  async addTaskComment(taskId: string, authorName: string, body: string) {
    const db = load();
    save({ ...db, comments: [...db.comments, { id: uid("tc"), taskId, authorName, body, createdAt: now() }] });
  }

  async getStarterKit(makerId: string) {
    return delay(load().kits.find((k) => k.makerId === makerId) ?? null, 60);
  }

  async listStarterKits() {
    return delay(load().kits);
  }

  async setStarterKitItem(kitId: string, step: number, completed: boolean) {
    const db = structuredClone(load());
    const kit = db.kits.find((k) => k.id === kitId);
    if (!kit) throw new Error("Starter kit not found");
    kit.items = kit.items.map((i) => (i.step === step ? { ...i, completed, completedAt: completed ? now() : null } : i));
    const wasDone = kit.status === "completed";
    kit.status = kit.items.every((i) => i.completed) ? "completed" : "in_progress";
    // Finishing "Store published" opens the shop to customers.
    const published = kit.items.find((i) => i.step === 8)?.completed ?? false;
    db.shops = db.shops.map((s) => (s.makerId === kit.makerId ? { ...s, isPublished: published } : s));
    if (kit.status === "completed" && !wasDone) {
      const m = db.makers.find((x) => x.id === kit.makerId);
      note(db, m?.userId, { type: "system", title: "Your store has launched", body: "All eight starter kit steps are complete.", href: "/maker" });
    }
    save(db);
  }

  // -------------------------------------------------------------------------
  // Freelancer onboarding
  // -------------------------------------------------------------------------
  async saveFreelancerApplication(userId: string, email: string, input: FreelancerApplicationInput, freelancerId?: string) {
    const db = structuredClone(load());
    const existing = freelancerId ? db.freelancers.find((f) => f.id === freelancerId) : db.freelancers.find((f) => f.userId === userId);
    const f: FreelancerProfile = {
      ...(existing ?? { id: uid("fl"), userId, rating: 0, completedTasks: 0, status: "applied", createdAt: now() }),
      name: input.fullName,
      initials: input.fullName.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase(),
      college: input.college,
      city: input.city,
      role: existing && existing.status !== "applied" ? existing.role : input.role,
      skills: input.skills,
      availability: input.availability,
      bio: input.bio,
      email,
    } as FreelancerProfile;
    db.freelancers = existing ? db.freelancers.map((x) => (x.id === f.id ? f : x)) : [...db.freelancers, f];
    if (!existing) note(db, DEMO_ADMIN_ID, { type: "system", title: "New freelancer application", body: `${f.name}, ${roleLabel[f.role]}`, href: "/admin/freelancers" });
    save(db);
    return f;
  }

  async completeFreelancerOnboarding(freelancerId: string) {
    const db = load();
    const f = db.freelancers.find((x) => x.id === freelancerId);
    if (f?.status !== "onboarding") throw new Error("Onboarding opens once your application is approved.");
    save({ ...db, freelancers: db.freelancers.map((x) => (x.id === freelancerId ? { ...x, status: "active" } : x)) });
  }

  // -------------------------------------------------------------------------
  // Admin
  // -------------------------------------------------------------------------
  async listAllMakers() {
    return delay(load().makers);
  }

  async reviewMakerApplication(makerId: string, decision: "under_review" | "approved" | "rejected" | "resubmission_required", notes?: string) {
    const db = structuredClone(load());
    const m = db.makers.find((x) => x.id === makerId);
    if (!m) throw new Error("Application not found");
    m.verificationStatus = decision;
    m.reviewerNotes = notes || null;
    if (decision === "approved") {
      m.verifiedAt = now();
      if (!db.shops.some((s) => s.makerId === makerId)) {
        db.shops.push({ id: uid("shop"), makerId, name: m.businessName, slug: m.slug, description: m.shortStory, bannerUrl: null, isPublished: false });
      }
      if (!db.kits.some((k) => k.makerId === makerId)) {
        db.kits.push({
          id: uid("kit"),
          makerId,
          status: "in_progress",
          items: businessRules.starterKitSteps.map((label, i) => ({ step: i + 1, label, completed: false, completedAt: null })),
        });
      }
    }
    db.docs = db.docs.map((d) => (d.makerId === makerId ? { ...d, status: decision } : d));
    const titles = {
      under_review: "Your application is under review",
      approved: "You're a Verified Maker",
      rejected: "Your application wasn't approved",
      resubmission_required: "Please update your application",
    };
    note(db, m.userId, {
      type: "verification",
      title: titles[decision],
      body: decision === "approved" ? "Your starter kit is ready and you can add products." : notes || "See your verification page for details.",
      href: decision === "approved" ? "/maker" : "/maker/onboarding",
    });
    save(db);
  }

  async listAllProducts() {
    return delay(liveProducts().sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  async moderateProduct(productId: string, decision: "approve" | "reject" | "remove", noteText?: string) {
    const db = structuredClone(load());
    const p = db.products.find((x) => x.id === productId);
    if (!p) throw new Error("Product not found");
    p.status = decision === "approve" ? (p.stock > 0 ? "published" : "out_of_stock") : decision === "reject" ? "rejected" : "draft";
    p.moderationNote = noteText || null;
    const m = db.makers.find((x) => x.id === p.makerId);
    note(db, m?.userId, {
      type: "product",
      title: decision === "approve" ? `${p.name} is live` : decision === "reject" ? `${p.name} needs changes` : `${p.name} was unpublished`,
      body: noteText || (decision === "approve" ? "Customers can now find it in the shop." : "See the note on the product."),
      href: "/maker/products",
    });
    save(db);
  }

  async listAllOrders() {
    return delay([...load().orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  async reviewFreelancer(freelancerId: string, decision: "approve" | "reject") {
    const db = structuredClone(load());
    const f = db.freelancers.find((x) => x.id === freelancerId);
    if (!f) throw new Error("Freelancer not found");
    f.status = decision === "approve" ? (f.status === "applied" ? "onboarding" : "active") : "inactive";
    note(db, f.userId, {
      type: "system",
      title: decision === "approve" ? "Welcome to the Swakriti talent network" : "Update on your application",
      body: decision === "approve" ? "Finish onboarding to join a pod." : "We can't offer a place right now.",
      href: "/freelancer",
    });
    save(db);
  }

  async createPod(name: string, members: Partial<Record<Pod["members"][number]["role"], string>>, makerId?: string | null) {
    const db = structuredClone(load());
    if (makerId && db.pods.some((p) => p.makerId === makerId)) throw new Error("This maker already has a pod.");
    const pod: Pod = {
      id: uid("pod"),
      name,
      makerId: makerId ?? null,
      members: roleOrder.filter((r) => members[r]).map((r) => ({ role: r, freelancerId: members[r]! })),
      performance: 0,
      status: roleOrder.every((r) => members[r]) ? "active" : "forming",
      createdAt: now(),
    };
    db.pods.push(pod);
    for (const m of pod.members) {
      const f = db.freelancers.find((x) => x.id === m.freelancerId);
      note(db, f?.userId, { type: "system", title: `You've joined ${pod.name}`, body: roleLabel[m.role], href: "/freelancer/pod" });
    }
    save(db);
    return pod;
  }

  async setPodMember(podId: string, role: Pod["members"][number]["role"], freelancerId: string) {
    const db = structuredClone(load());
    const pod = db.pods.find((p) => p.id === podId);
    if (!pod) throw new Error("Pod not found");
    const f = db.freelancers.find((x) => x.id === freelancerId);
    if (f?.role !== role) throw new Error(`${f?.name ?? "This freelancer"} isn't a ${roleLabel[role]} freelancer.`);
    pod.members = [...pod.members.filter((m) => m.role !== role), { role, freelancerId }].sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role));
    if (pod.members.length === 3 && pod.status === "forming") pod.status = "active";
    note(db, f.userId, { type: "system", title: `You've joined ${pod.name}`, body: roleLabel[role], href: "/freelancer/pod" });
    save(db);
  }

  async assignPodToMaker(podId: string, makerId: string) {
    const db = structuredClone(load());
    db.pods = db.pods.map((p) => (p.makerId === makerId && p.id !== podId ? { ...p, makerId: null } : p.id === podId ? { ...p, makerId } : p));
    const m = db.makers.find((x) => x.id === makerId);
    const pod = db.pods.find((p) => p.id === podId)!;
    note(db, m?.userId, { type: "system", title: `${pod.name} is now your pod`, body: "Meet your three-person team.", href: "/maker/pod" });
    save(db);
  }

  async autoAssignPod(makerId: string) {
    const db = load();
    const maker = db.makers.find((m) => m.id === makerId);
    if (!maker || maker.verificationStatus !== "approved") throw new Error("Only verified makers can be given a pod.");
    if (db.pods.some((p) => p.makerId === makerId)) throw new Error("This maker already has a pod.");
    const { picks, missing } = matchPod(db.freelancers, db.pods);
    if (missing.length) throw new Error(`No available ${missing.map((r) => roleLabel[r]).join(", ")} freelancer. Assign members manually.`);
    const name = `Pod ${maker.businessName.split(" ")[0]}`;
    return this.createPod(name, Object.fromEntries(roleOrder.map((r) => [r, picks[r]!.id])), makerId);
  }
}
