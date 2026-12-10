import type { FreelancerProfile, MakerWithPrivate, Pod, Review, StarterKit, Task, VerificationDocument } from "@/lib/types";
import { businessRules } from "@/lib/config/business";

// DEMO DATA: reviews, freelancers, pods, tasks and maker applications.

export const reviews: Review[] = [
  { id: "rv_01", productId: "pr_neel_vase", makerId: "mk_ramesh", customerName: "Ishita M.", rating: 5, title: "Even prettier in person", body: "The cobalt is so deep and the brushwork is clearly by hand. Packed beautifully, arrived without a scratch.", createdAt: "2026-11-24T10:00:00.000Z" },
  { id: "rv_02", productId: "pr_neel_vase", makerId: "mk_ramesh", customerName: "Rohan K.", rating: 4, title: "Lovely gift", body: "Bought it for my mother. Slightly smaller than I imagined, but the craftsmanship is wonderful.", createdAt: "2026-11-18T10:00:00.000Z" },
  { id: "rv_03", productId: "pr_chai_mugs", makerId: "mk_ramesh", customerName: "Aarav S.", rating: 5, title: "My daily chai mug now", body: "Perfect size for cutting chai and they feel great in the hand.", createdAt: "2026-11-21T10:00:00.000Z" },
  { id: "rv_04", productId: "pr_bhujodi_shawl", makerId: "mk_hiralben", customerName: "Kavya R.", rating: 5, title: "Warm and so soft", body: "You can feel it's handwoven. The note from Hiralben in the parcel made my day.", createdAt: "2026-11-20T10:00:00.000Z" },
  { id: "rv_05", productId: "pr_kala_stole", makerId: "mk_hiralben", customerName: "Neha J.", rating: 4, title: "Breathable, beautiful indigo", body: "A little colour came off in the first wash, as the care note said. Softer every wash.", createdAt: "2026-11-09T10:00:00.000Z" },
  { id: "rv_06", productId: "pr_kundan_jhumka", makerId: "mk_meera", customerName: "Sneha P.", rating: 5, title: "Light and stunning", body: "Wore them to a wedding for six hours with no discomfort. The meenakari on the back is gorgeous.", createdAt: "2026-11-23T10:00:00.000Z" },
  { id: "rv_07", productId: "pr_kundan_jhumka", makerId: "mk_meera", customerName: "Pooja T.", rating: 5, title: "Real craftsmanship", body: "So much better than showroom pieces at twice the price.", createdAt: "2026-11-15T10:00:00.000Z" },
  { id: "rv_08", productId: "pr_sheesham_box", makerId: "mk_imran", customerName: "Vikram D.", rating: 5, title: "Heirloom quality", body: "The carving is deep and crisp. Smells faintly of beeswax. My wife loves it.", createdAt: "2026-11-17T10:00:00.000Z" },
  { id: "rv_09", productId: "pr_mirror_cushion", makerId: "mk_nisha", customerName: "Ananya G.", rating: 5, title: "Brightens the whole sofa", body: "The green is rich and the mirrors are stitched really securely. Ordering two more.", createdAt: "2026-11-25T10:00:00.000Z" },
  { id: "rv_10", productId: "pr_mirror_cushion", makerId: "mk_nisha", customerName: "Dhruv B.", rating: 4, title: "Good quality", body: "Very well made. Took a day longer than expected to arrive.", createdAt: "2026-11-12T10:00:00.000Z" },
  { id: "rv_11", productId: "pr_brass_diya", makerId: "mk_gopal", customerName: "Meenal S.", rating: 5, title: "Perfect for Diwali", body: "Heavy, well finished, and the hammered texture glows when lit.", createdAt: "2026-11-02T10:00:00.000Z" },
  { id: "rv_12", productId: "pr_neem_soap", makerId: "mk_ananya", customerName: "Tanvi A.", rating: 5, title: "Gentle on sensitive skin", body: "My skin usually reacts to soaps. Not these. Subtle herbal smell.", createdAt: "2026-11-22T10:00:00.000Z" },
  { id: "rv_13", productId: "pr_neem_soap", makerId: "mk_ananya", customerName: "Karan V.", rating: 4, title: "Lasts long", body: "Bars last a good month each if you keep them dry.", createdAt: "2026-11-11T10:00:00.000Z" },
  { id: "rv_14", productId: "pr_gond_tree", makerId: "mk_kamla", customerName: "Riya N.", rating: 5, title: "A centrepiece", body: "The detail is unbelievable up close. Framed it and it's the first thing guests notice.", createdAt: "2026-11-19T10:00:00.000Z" },
  { id: "rv_15", productId: "pr_dhokra_elephant", makerId: "mk_somnath", customerName: "Arjun M.", rating: 5, title: "Ancient technique, modern home", body: "Loved reading about the lost-wax process. The texture is incredible.", createdAt: "2026-11-14T10:00:00.000Z" },
  { id: "rv_16", productId: "pr_chikan_dupatta", makerId: "mk_fatima", customerName: "Zara H.", rating: 5, title: "Featherlight", body: "The shadow work is so fine. Real Lucknowi chikan, not machine work.", createdAt: "2026-11-24T10:00:00.000Z" },
  { id: "rv_17", productId: "pr_khavda_plate", makerId: "mk_abdul", customerName: "Maya L.", rating: 4, title: "Earthy and beautiful", body: "Each smoke mark makes it unique. Hung it in the dining room.", createdAt: "2026-11-16T10:00:00.000Z" },
  { id: "rv_18", productId: "pr_lacquer_bowls", makerId: "mk_shivanna", customerName: "Nikhil R.", rating: 5, title: "My kids love them", body: "Bright colours and safe dyes. Using them for dry fruits.", createdAt: "2026-11-23T10:00:00.000Z" },
  { id: "rv_19", productId: "pr_jaali_tray", makerId: "mk_imran", customerName: "Shreya K.", rating: 5, title: "Gorgeous jaali", body: "The lattice is so delicate. Heavier and sturdier than I expected.", createdAt: "2026-11-07T10:00:00.000Z" },
  { id: "rv_20", productId: "pr_temple_necklace", makerId: "mk_meera", customerName: "Divya C.", rating: 5, title: "Statement piece", body: "Hallmarked and beautifully engraved. Worth every rupee.", createdAt: "2026-11-05T10:00:00.000Z" },
];

export const freelancers: FreelancerProfile[] = [
  { id: "fl_01", userId: "demo_freelancer", name: "Riya Shah", initials: "RS", college: "MSU Baroda, Faculty of Commerce", city: "Vadodara", role: "store_ops", skills: ["Catalogue management", "Order operations", "Excel"], availability: "available", rating: 4.8, completedTasks: 34, status: "active" },
  { id: "fl_02", name: "Kabir Mehta", initials: "KM", college: "MSU Baroda, Faculty of Fine Arts", city: "Vadodara", role: "content_reach", skills: ["Product photography", "Reels", "Copywriting"], availability: "limited", rating: 4.9, completedTasks: 41, status: "active" },
  { id: "fl_03", name: "Ananya Desai", initials: "AD", college: "Navrachana University", city: "Vadodara", role: "finance_pricing", skills: ["Costing", "GST basics", "Pricing strategy"], availability: "available", rating: 4.7, completedTasks: 28, status: "active" },
  { id: "fl_04", name: "Harsh Patel", initials: "HP", college: "Parul University", city: "Vadodara", role: "store_ops", skills: ["Shopify", "Inventory", "Customer support"], availability: "available", rating: 4.6, completedTasks: 22, status: "active" },
  { id: "fl_05", name: "Sana Khan", initials: "SK", college: "MSU Baroda, Faculty of Journalism", city: "Vadodara", role: "content_reach", skills: ["Storytelling", "Instagram", "Canva"], availability: "available", rating: 4.8, completedTasks: 30, status: "active" },
  { id: "fl_06", name: "Dev Joshi", initials: "DJ", college: "Navrachana University", city: "Vadodara", role: "finance_pricing", skills: ["Unit economics", "Bookkeeping", "Sheets"], availability: "limited", rating: 4.5, completedTasks: 19, status: "active" },
  { id: "fl_07", name: "Mitali Rao", initials: "MR", college: "Parul University", city: "Vadodara", role: "store_ops", skills: ["Listing SEO", "Logistics", "Packaging"], availability: "available", rating: 4.7, completedTasks: 25, status: "active" },
  { id: "fl_08", name: "Aditya Nair", initials: "AN", college: "MSU Baroda, Faculty of Fine Arts", city: "Vadodara", role: "content_reach", skills: ["Photography", "Lightroom", "Video editing"], availability: "full", rating: 4.9, completedTasks: 37, status: "active" },
  { id: "fl_09", name: "Pooja Trivedi", initials: "PT", college: "MSU Baroda, Faculty of Commerce", city: "Vadodara", role: "finance_pricing", skills: ["Costing", "Payout reconciliation"], availability: "available", rating: 4.6, completedTasks: 21, status: "active" },
  { id: "fl_10", name: "Yash Solanki", initials: "YS", college: "ITM Vocational University", city: "Vadodara", role: "store_ops", skills: ["Operations", "WhatsApp Business"], availability: "available", rating: 4.4, completedTasks: 16, status: "active" },
  { id: "fl_11", name: "Isha Bhatt", initials: "IB", college: "Navrachana University", city: "Vadodara", role: "content_reach", skills: ["Copywriting", "Hindi & Gujarati content"], availability: "available", rating: 0, completedTasks: 0, status: "onboarding" },
  { id: "fl_12", name: "Nirav Chauhan", initials: "NC", college: "Parul University", city: "Vadodara", role: "finance_pricing", skills: ["Accounting", "Tally"], availability: "available", rating: 0, completedTasks: 0, status: "applied" },
];

const podOf = (id: string, name: string, makerId: string, store: string, content: string, finance: string, performance: number, createdAt: string): Pod => ({
  id,
  name,
  makerId,
  members: [
    { role: "store_ops", freelancerId: store },
    { role: "content_reach", freelancerId: content },
    { role: "finance_pricing", freelancerId: finance },
  ],
  performance,
  status: "active",
  createdAt,
});

export const pods: Pod[] = [
  podOf("pod_01", "Pod Neel", "mk_ramesh", "fl_01", "fl_02", "fl_03", 92, "2026-08-20T10:00:00.000Z"),
  podOf("pod_02", "Pod Vankar", "mk_hiralben", "fl_04", "fl_05", "fl_06", 86, "2026-08-24T10:00:00.000Z"),
  podOf("pod_03", "Pod Aangan", "mk_nisha", "fl_07", "fl_08", "fl_09", 94, "2026-09-03T10:00:00.000Z"),
  podOf("pod_04", "Pod Kundan", "mk_meera", "fl_10", "fl_02", "fl_03", 81, "2026-09-10T10:00:00.000Z"),
];

type SeedTask = Omit<Task, "deliverables" | "createdAt" | "updatedAt">;
const rawTasks: SeedTask[] = [
  { id: "tk_01", podId: "pod_01", makerId: "mk_ramesh", assigneeId: "fl_02", title: "Shoot new mug collection", description: "Natural-light photos on linen backdrop, 6 angles per SKU.", priority: "high", status: "in_progress", dueDate: "2026-12-02" },
  { id: "tk_02", podId: "pod_01", makerId: "mk_ramesh", assigneeId: "fl_03", title: "Review pricing for serving bowls", description: "Recalculate cost with new glaze supplier rates.", priority: "medium", status: "in_review", dueDate: "2026-11-30" },
  { id: "tk_03", podId: "pod_01", makerId: "mk_ramesh", assigneeId: "fl_01", title: "Update stock after kiln batch", description: "Add 14 vases and 22 mugs from the 26 Nov firing.", priority: "medium", status: "completed", dueDate: "2026-11-27" },
  { id: "tk_04", podId: "pod_02", makerId: "mk_hiralben", assigneeId: "fl_05", title: "Write 'Meet the Weaver' story", description: "300-word story and 3 Instagram captions from interview notes.", priority: "high", status: "todo", dueDate: "2026-12-04" },
  { id: "tk_05", podId: "pod_02", makerId: "mk_hiralben", assigneeId: "fl_04", title: "List winter shawls", description: "Create 4 listings with measurements and care instructions.", priority: "high", status: "in_progress", dueDate: "2026-12-01" },
  { id: "tk_06", podId: "pod_02", makerId: "mk_hiralben", assigneeId: "fl_06", title: "Set up payout bank details", description: "Collect cancelled cheque and verify IFSC.", priority: "low", status: "completed", dueDate: "2026-11-20" },
  { id: "tk_07", podId: "pod_03", makerId: "mk_nisha", assigneeId: "fl_08", title: "Festive campaign reel", description: "30-second reel featuring cushion and lamp collection.", priority: "medium", status: "in_review", dueDate: "2026-11-29" },
  { id: "tk_08", podId: "pod_03", makerId: "mk_nisha", assigneeId: "fl_07", title: "Restock soy candles", description: "Coordinate with Kumbharwada potters for 40 new pots.", priority: "high", status: "todo", dueDate: "2026-12-03" },
  { id: "tk_09", podId: "pod_03", makerId: "mk_nisha", assigneeId: "fl_09", title: "Monthly payout reconciliation", description: "Match November orders against the split ledger.", priority: "medium", status: "todo", dueDate: "2026-12-05" },
  { id: "tk_10", podId: "pod_03", makerId: "mk_nisha", assigneeId: "fl_07", title: "Pack corporate gifting order", description: "25 gift boxes for a Vadodara design firm.", priority: "high", status: "completed", dueDate: "2026-11-25" },
  { id: "tk_11", podId: "pod_04", makerId: "mk_meera", assigneeId: "fl_10", title: "Create jewelry catalogue", description: "List 8 new kundan pieces with sizing guide.", priority: "high", status: "in_progress", dueDate: "2026-12-06" },
  { id: "tk_12", podId: "pod_04", makerId: "mk_meera", assigneeId: "fl_02", title: "Macro photography for kundan", description: "Close-ups showing foil setting and meenakari reverse.", priority: "medium", status: "todo", dueDate: "2026-12-08" },
  { id: "tk_13", podId: "pod_04", makerId: "mk_meera", assigneeId: "fl_03", title: "Silver price sensitivity sheet", description: "Model margins at ±10% silver price.", priority: "low", status: "in_progress", dueDate: "2026-12-10" },
  { id: "tk_14", podId: "pod_01", makerId: "mk_ramesh", assigneeId: "fl_02", title: "Write craft-process captions", description: "Five posts explaining the Khurja glazing process.", priority: "low", status: "todo", dueDate: "2026-12-09" },
  { id: "tk_15", podId: "pod_02", makerId: "mk_hiralben", assigneeId: "fl_06", title: "Cost sheet for kala cotton stole", description: "Include spinning, dyeing and weaving labour hours.", priority: "medium", status: "in_review", dueDate: "2026-11-30" },
];


// Seed timestamps: created a week before the due date, last touched two days before it.
const shift = (date: string, days: number) => new Date(new Date(`${date}T10:00:00.000Z`).getTime() + days * 864e5).toISOString();
const seedDeliverables: Record<string, Task["deliverables"]> = {
  tk_03: [{ id: "dl_01", name: "Stock update sheet (26 Nov firing)", url: "https://docs.google.com/spreadsheets", addedBy: "Riya Shah", addedAt: "2026-11-26T15:00:00.000Z" }],
  tk_07: [{ id: "dl_02", name: "Festive reel, draft 2", url: "https://drive.google.com", addedBy: "Aditya Nair", addedAt: "2026-11-27T12:00:00.000Z" }],
  tk_10: [{ id: "dl_03", name: "Packing checklist and photos", url: "https://drive.google.com", addedBy: "Mitali Rao", addedAt: "2026-11-25T09:00:00.000Z" }],
};
export const tasks: Task[] = rawTasks.map((t) => ({
  ...t,
  deliverables: seedDeliverables[t.id] ?? [],
  createdAt: shift(t.dueDate!, -7),
  updatedAt: shift(t.dueDate!, t.status === "todo" ? -6 : -2),
}));

// Maker applications that are not yet approved. They are never shown publicly.
const applicant = (m: Omit<MakerWithPrivate, "featured" | "verifiedAt" | "impact" | "heritage">): MakerWithPrivate => ({
  ...m,
  featured: false,
  verifiedAt: null,
  heritage: "",
  impact: "",
});

export const makerApplications: MakerWithPrivate[] = [
  applicant({
    id: "app_01", slug: "app-01", name: "Lalitaben Rathwa", businessName: "Rathwa Pithora Art", craft: "Pithora painting", categoryId: "cat_art",
    city: "Chhota Udepur", state: "Gujarat", yearsOfExperience: 22, shortStory: "Paints Pithora murals, the ritual art of the Rathwa community, on canvas and handmade paper.", biography: "Lalitaben learned Pithora from her father, a lakhara (ritual painter). She now paints smaller works so the tradition can travel beyond village walls.",
    process: ["Wall or canvas is coated with cow dung and chalk", "Natural pigments are mixed with milk and mahuda liquor", "Horses and deities are painted freehand"], materials: ["Natural pigments", "Handmade paper", "Cotton canvas"], verificationStatus: "submitted", initials: "LR",
    portraitTone: "#8a5a2b", art: { kind: "painting", base: "#8a5a2b", accent: "#e8c98f", bg: "#f3e6dc" }, joinedAt: "2026-11-26T10:00:00.000Z",
    submittedAt: "2026-11-26T10:00:00.000Z", businessType: "Sole proprietor", phone: "98XXXXXX01", email: "app_01@example.in",
    reviewerNotes: null,
  }),
  applicant({
    id: "app_02", slug: "app-02", name: "Mohammed Salim", businessName: "Salim Bandhani House", craft: "Bandhani tie-dye", categoryId: "cat_textiles",
    city: "Jamnagar", state: "Gujarat", yearsOfExperience: 15, shortStory: "Ties and dyes bandhani odhnis in Jamnagar, a family trade for four generations.", biography: "Mohammed runs a small dye house with his brothers. Their women tie the dots at home; the family dyes in small batches.",
    process: ["Fabric is marked with a block-printed grid", "Tiny points are pinched and tied with thread", "Dyed light to dark, untied by hand"], materials: ["Cotton and silk", "Azo-free dyes", "Cotton thread"], verificationStatus: "under_review", initials: "MS",
    portraitTone: "#9c3d2b", art: { kind: "textile", base: "#9c3d2b", accent: "#e8c98f", bg: "#f3e6dc" }, joinedAt: "2026-11-22T10:00:00.000Z",
    submittedAt: "2026-11-22T10:00:00.000Z", businessType: "Sole proprietor", phone: "98XXXXXX02", email: "app_02@example.in",
    reviewerNotes: null,
  }),
  applicant({
    id: "app_03", slug: "app-03", name: "Deepa Kulkarni", businessName: "Kulkarni Paithani", craft: "Paithani weaving", categoryId: "cat_textiles",
    city: "Yeola", state: "Maharashtra", yearsOfExperience: 19, shortStory: "Weaves Paithani saris on a pit loom in Yeola with silk and zari.", biography: "Deepa trained under her mother-in-law and now runs two looms.",
    process: ["Silk is dyed and wound", "Tapestry-style motifs are woven by hand", "Zari border woven separately"], materials: ["Mulberry silk", "Zari"], verificationStatus: "resubmission_required", initials: "DK",
    portraitTone: "#5b2a6e", art: { kind: "stole", base: "#5b2a6e", accent: "#e8c98f", bg: "#f3e6dc" }, joinedAt: "2026-11-15T10:00:00.000Z",
    submittedAt: "2026-11-15T10:00:00.000Z", businessType: "Sole proprietor", phone: "98XXXXXX03", email: "app_03@example.in",
    reviewerNotes: "Craft evidence photos are blurry. Please upload clearer images of work in progress.",
  }),
  applicant({
    id: "app_04", slug: "app-04", name: "Tenzin Dolma", businessName: "Dolma Thangka Studio", craft: "Thangka painting", categoryId: "cat_art",
    city: "Dharamshala", state: "Himachal Pradesh", yearsOfExperience: 12, shortStory: "Paints Buddhist thangkas with mineral pigments in Dharamshala.", biography: "Tenzin studied at a monastic art school for nine years.",
    process: ["Canvas is stretched and primed with gesso", "Iconometric grid is drawn", "Mineral pigments and gold are applied"], materials: ["Cotton canvas", "Mineral pigments", "24k gold"], verificationStatus: "submitted", initials: "TD",
    portraitTone: "#7d2f2f", art: { kind: "painting", base: "#7d2f2f", accent: "#e8c98f", bg: "#f3e6dc" }, joinedAt: "2026-11-27T10:00:00.000Z",
    submittedAt: "2026-11-27T10:00:00.000Z", businessType: "Sole proprietor", phone: "98XXXXXX04", email: "app_04@example.in",
    reviewerNotes: null,
  }),
  applicant({
    id: "app_05", slug: "app-05", name: "Bharat Mistry", businessName: "Mistry Sankheda Furniture", craft: "Sankheda lacquer furniture", categoryId: "cat_woodcraft",
    city: "Sankheda", state: "Gujarat", yearsOfExperience: 27, shortStory: "Makes Sankheda lacquer furniture with teak and hand-painted motifs.", biography: "Bharat's family has turned teak on hand lathes in Sankheda for three generations.",
    process: ["Teak is turned on a hand lathe", "Lacquer is applied while the wood spins", "Motifs are painted and burnished"], materials: ["Teak", "Lac", "Tin foil"], verificationStatus: "draft", initials: "BM",
    portraitTone: "#7a4b2a", art: { kind: "box", base: "#7a4b2a", accent: "#e8c98f", bg: "#f3e6dc" }, joinedAt: "2026-11-28T08:00:00.000Z",
    submittedAt: null, businessType: "Sole proprietor", phone: "98XXXXXX05", email: "app_05@example.in",
    reviewerNotes: null,
  }),
];


const docTypes = ["identity", "business", "craft_evidence"] as const;
const docNames = { identity: "aadhaar-masked.pdf", business: "udyam-certificate.pdf", craft_evidence: "workshop-photos.zip", other: "other.pdf" };
export const verificationDocuments: VerificationDocument[] = makerApplications
  .filter((a) => a.verificationStatus !== "draft")
  .flatMap((a) =>
    docTypes.map((d) => ({
      id: `${a.id}_${d}`,
      makerId: a.id,
      documentType: d,
      fileName: docNames[d],
      storagePath: null,
      status: a.verificationStatus,
      reviewerNotes: d === "craft_evidence" ? a.reviewerNotes ?? null : null,
      submittedAt: a.submittedAt!,
    })),
  );

/** Starter kits for the 12 approved makers. The first six have launched; the rest are part-way. */
export function seedStarterKits(makerIds: string[]): StarterKit[] {
  return makerIds.map((id, i) => ({
    id: `kit_${id.slice(3)}`,
    makerId: id,
    status: i < 6 ? "completed" : "in_progress",
    items: businessRules.starterKitSteps.map((label, s) => {
      const completed = i < 6 || s < 8 - (i - 4);
      return { step: s + 1, label, completed, completedAt: completed ? "2026-10-15T10:00:00.000Z" : null };
    }),
  }));
}
