/**
 * Fixed tag taxonomy for the talent parser. The parser (Claude or the
 * rule-based fallback) may only emit ids from these lists, so tags stay
 * consistent and can be filtered and matched. Add new entries here; the ids
 * are stored in the database, so never rename an existing id.
 */
import type { FreelancerRole } from "@/lib/types";

export type DomainId =
  | "ecommerce_ops"
  | "marketing_content"
  | "design_creative"
  | "finance_pricing"
  | "data_analytics"
  | "tech_web"
  | "customer_support"
  | "craft_textiles"
  | "business_strategy";

export const DOMAINS: { id: DomainId; label: string; roles: FreelancerRole[] }[] = [
  { id: "ecommerce_ops", label: "E-commerce & operations", roles: ["store_ops"] },
  { id: "marketing_content", label: "Marketing & content", roles: ["content_reach"] },
  { id: "design_creative", label: "Design & creative", roles: ["content_reach"] },
  { id: "finance_pricing", label: "Finance & pricing", roles: ["finance_pricing"] },
  { id: "data_analytics", label: "Data & analytics", roles: ["finance_pricing", "store_ops"] },
  { id: "tech_web", label: "Tech & web", roles: ["store_ops"] },
  { id: "customer_support", label: "Customer support", roles: ["store_ops"] },
  { id: "craft_textiles", label: "Crafts, textiles & fashion", roles: ["content_reach", "store_ops"] },
  { id: "business_strategy", label: "Business & strategy", roles: ["finance_pricing", "store_ops", "content_reach"] },
];

export interface SkillDef {
  id: string;
  label: string;
  domain: DomainId;
  /** lower-case phrases matched as whole words by the rule-based parser */
  aliases: string[];
}

export const SKILLS: SkillDef[] = [
  // E-commerce & operations
  { id: "product_listing", label: "Product listing", domain: "ecommerce_ops", aliases: ["product listing", "catalog management", "catalogue management", "cataloguing", "listings"] },
  { id: "marketplace_ops", label: "Marketplace operations", domain: "ecommerce_ops", aliases: ["amazon seller", "flipkart seller", "meesho", "etsy", "marketplace", "seller central", "e-commerce operations", "ecommerce operations"] },
  { id: "shopify", label: "Shopify / store builders", domain: "ecommerce_ops", aliases: ["shopify", "woocommerce", "dukaan", "wix", "store setup"] },
  { id: "inventory", label: "Inventory management", domain: "ecommerce_ops", aliases: ["inventory", "stock management", "warehouse"] },
  { id: "logistics", label: "Shipping & logistics", domain: "ecommerce_ops", aliases: ["logistics", "shipping", "shiprocket", "delhivery", "order fulfilment", "order fulfillment", "supply chain"] },
  { id: "order_management", label: "Order management", domain: "ecommerce_ops", aliases: ["order management", "order processing", "returns management"] },
  { id: "vendor_coordination", label: "Vendor coordination", domain: "ecommerce_ops", aliases: ["vendor management", "vendor coordination", "procurement", "sourcing"] },
  // Marketing & content
  { id: "social_media", label: "Social media management", domain: "marketing_content", aliases: ["social media", "instagram", "facebook page", "community management", "reels", "smm"] },
  { id: "content_writing", label: "Content writing", domain: "marketing_content", aliases: ["content writing", "blog", "blogging", "article writing", "creative writing", "writer"] },
  { id: "copywriting", label: "Copywriting", domain: "marketing_content", aliases: ["copywriting", "copywriter", "ad copy", "product descriptions"] },
  { id: "seo", label: "SEO", domain: "marketing_content", aliases: ["seo", "search engine optimization", "search engine optimisation", "keyword research"] },
  { id: "performance_marketing", label: "Ads & performance marketing", domain: "marketing_content", aliases: ["meta ads", "facebook ads", "google ads", "performance marketing", "paid ads", "ppc"] },
  { id: "email_whatsapp_marketing", label: "Email & WhatsApp marketing", domain: "marketing_content", aliases: ["email marketing", "mailchimp", "whatsapp business", "whatsapp marketing", "newsletter"] },
  { id: "influencer_outreach", label: "Influencer & PR outreach", domain: "marketing_content", aliases: ["influencer", "public relations", "pr outreach", "collaborations"] },
  { id: "storytelling", label: "Brand storytelling", domain: "marketing_content", aliases: ["storytelling", "brand story", "branding", "brand building"] },
  { id: "translation", label: "Translation", domain: "marketing_content", aliases: ["translation", "translator", "localisation", "localization"] },
  // Design & creative
  { id: "product_photography", label: "Product photography", domain: "design_creative", aliases: ["product photography", "photography", "photographer", "dslr", "lightroom"] },
  { id: "graphic_design", label: "Graphic design", domain: "design_creative", aliases: ["graphic design", "photoshop", "illustrator", "coreldraw", "poster design", "logo design"] },
  { id: "canva", label: "Canva", domain: "design_creative", aliases: ["canva"] },
  { id: "video_editing", label: "Video editing", domain: "design_creative", aliases: ["video editing", "premiere pro", "capcut", "final cut", "davinci", "after effects", "video production"] },
  { id: "ui_ux", label: "UI/UX design", domain: "design_creative", aliases: ["ui/ux", "ux design", "ui design", "figma", "wireframing", "prototyping"] },
  { id: "illustration", label: "Illustration", domain: "design_creative", aliases: ["illustration", "sketching", "drawing", "digital art"] },
  // Finance & pricing
  { id: "accounting", label: "Accounting & bookkeeping", domain: "finance_pricing", aliases: ["accounting", "bookkeeping", "accounts", "ledger", "financial accounting"] },
  { id: "tally", label: "Tally / Zoho Books", domain: "finance_pricing", aliases: ["tally", "tally erp", "tally prime", "zoho books", "quickbooks"] },
  { id: "gst_tax", label: "GST & taxation", domain: "finance_pricing", aliases: ["gst", "taxation", "income tax", "tds", "gst filing"] },
  { id: "pricing", label: "Pricing & costing", domain: "finance_pricing", aliases: ["pricing", "costing", "cost analysis", "margin analysis", "unit economics"] },
  { id: "budgeting", label: "Budgeting & forecasting", domain: "finance_pricing", aliases: ["budgeting", "forecasting", "financial planning", "financial modelling", "financial modeling"] },
  { id: "payments_invoicing", label: "Payments & invoicing", domain: "finance_pricing", aliases: ["invoicing", "billing", "payments", "razorpay", "upi"] },
  // Data & analytics
  { id: "excel", label: "Excel / Google Sheets", domain: "data_analytics", aliases: ["excel", "ms excel", "google sheets", "spreadsheets", "vlookup", "pivot table", "pivot tables"] },
  { id: "data_analysis", label: "Data analysis", domain: "data_analytics", aliases: ["data analysis", "data analytics", "analytics", "statistics", "sql", "power bi", "tableau"] },
  { id: "market_research", label: "Market research", domain: "data_analytics", aliases: ["market research", "competitor analysis", "survey", "consumer research"] },
  { id: "web_analytics", label: "Web & social analytics", domain: "data_analytics", aliases: ["google analytics", "instagram insights", "meta insights", "web analytics"] },
  // Tech & web
  { id: "web_development", label: "Web development", domain: "tech_web", aliases: ["web development", "html", "css", "javascript", "react", "next.js", "wordpress", "frontend", "full stack"] },
  { id: "programming", label: "Programming", domain: "tech_web", aliases: ["python", "java", "c++", "programming", "coding", "software development"] },
  { id: "no_code_automation", label: "No-code & automation", domain: "tech_web", aliases: ["zapier", "no-code", "automation", "google forms", "notion", "airtable"] },
  // Customer support
  { id: "customer_service", label: "Customer service", domain: "customer_support", aliases: ["customer service", "customer support", "customer care", "client servicing", "call handling"] },
  { id: "communication", label: "Communication", domain: "customer_support", aliases: ["communication skills", "public speaking", "presentation skills", "anchoring", "debate"] },
  // Crafts, textiles & fashion
  { id: "textile_knowledge", label: "Textiles & fabrics", domain: "craft_textiles", aliases: ["textile", "textiles", "fabric", "handloom", "weaving", "block print", "bandhani", "embroidery"] },
  { id: "fashion_styling", label: "Fashion & styling", domain: "craft_textiles", aliases: ["fashion design", "fashion styling", "styling", "merchandising", "visual merchandising"] },
  { id: "handicraft", label: "Handicrafts", domain: "craft_textiles", aliases: ["handicraft", "handicrafts", "pottery", "macrame", "crochet", "jewellery making", "artisan"] },
  // Business & strategy
  { id: "sales", label: "Sales & negotiation", domain: "business_strategy", aliases: ["sales", "negotiation", "business development", "lead generation", "b2b"] },
  { id: "project_management", label: "Project management", domain: "business_strategy", aliases: ["project management", "event management", "coordination", "team lead", "trello", "jira"] },
  { id: "entrepreneurship", label: "Entrepreneurship", domain: "business_strategy", aliases: ["entrepreneur", "entrepreneurship", "startup", "founded", "co-founded", "e-cell"] },
];

export const LANGUAGES = [
  { id: "english", label: "English" },
  { id: "hindi", label: "Hindi" },
  { id: "gujarati", label: "Gujarati" },
  { id: "marathi", label: "Marathi" },
  { id: "bengali", label: "Bengali" },
  { id: "tamil", label: "Tamil" },
  { id: "telugu", label: "Telugu" },
  { id: "kannada", label: "Kannada" },
  { id: "malayalam", label: "Malayalam" },
  { id: "punjabi", label: "Punjabi" },
  { id: "urdu", label: "Urdu" },
  { id: "odia", label: "Odia" },
  { id: "sanskrit", label: "Sanskrit" },
] as const;
export type LanguageId = (typeof LANGUAGES)[number]["id"];

export const EDUCATION_LEVELS = [
  { id: "school_10", label: "Class 10" },
  { id: "school_12", label: "Class 12" },
  { id: "diploma", label: "Diploma" },
  { id: "undergrad_pursuing", label: "Undergraduate (pursuing)" },
  { id: "undergrad", label: "Undergraduate" },
  { id: "postgrad_pursuing", label: "Postgraduate (pursuing)" },
  { id: "postgrad", label: "Postgraduate" },
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number]["id"];

export const EXPERIENCE_LEVELS = [
  { id: "fresher", label: "Fresher" },
  { id: "some_experience", label: "Some experience (internships / projects)" },
  { id: "experienced", label: "Experienced (1+ year)" },
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number]["id"];

export const ACHIEVEMENT_CATEGORIES = [
  { id: "academic", label: "Academic merit" },
  { id: "competition", label: "Competitions & hackathons" },
  { id: "certification", label: "Certifications & courses" },
  { id: "leadership", label: "Leadership" },
  { id: "volunteering", label: "Volunteering & NSS/NCC" },
  { id: "sports", label: "Sports" },
  { id: "arts_culture", label: "Arts & culture" },
  { id: "publication", label: "Publications & portfolio" },
  { id: "entrepreneurship", label: "Entrepreneurship" },
] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number]["id"];

export const DOC_KINDS = [
  { id: "resume", label: "Resume / CV" },
  { id: "marksheet", label: "Marksheet / board result (DigiLocker PDF)" },
  { id: "certificate", label: "Certificate" },
  { id: "achievement", label: "Award / achievement proof" },
  { id: "other", label: "Other" },
] as const;
export type DocKind = (typeof DOC_KINDS)[number]["id"];

export const HANDLE_FIELDS = [
  { id: "linkedin", label: "LinkedIn profile URL", placeholder: "https://www.linkedin.com/in/your-name" },
  { id: "instagram", label: "Instagram", placeholder: "@yourhandle" },
  { id: "github", label: "GitHub", placeholder: "github.com/yourname" },
  { id: "behance", label: "Behance / Dribbble", placeholder: "behance.net/yourname" },
  { id: "youtube", label: "YouTube", placeholder: "youtube.com/@yourchannel" },
  { id: "x", label: "X (Twitter)", placeholder: "@yourhandle" },
  { id: "portfolio", label: "Portfolio / website", placeholder: "https://..." },
] as const;
export type HandleId = (typeof HANDLE_FIELDS)[number]["id"];

export type TagCategory = "skill" | "domain" | "language" | "education" | "achievement" | "experience";

export const CATEGORY_LABEL: Record<TagCategory, string> = {
  skill: "Skills",
  domain: "Domains",
  language: "Languages",
  education: "Education",
  achievement: "Achievements",
  experience: "Experience level",
};

const skillById = new Map(SKILLS.map((s) => [s.id, s]));
export const getSkill = (id: string) => skillById.get(id);
export const domainLabel = (id: string) => DOMAINS.find((d) => d.id === id)?.label ?? id;

/** Human label for any tag id in a category. Free-form ("other:...") skills keep their own label. */
export function tagLabel(category: TagCategory, tag: string): string {
  const pick = (list: readonly { id: string; label: string }[]) => list.find((x) => x.id === tag)?.label;
  switch (category) {
    case "skill":
      return skillById.get(tag)?.label ?? tag.replace(/^other:/, "").replace(/_/g, " ");
    case "domain":
      return domainLabel(tag);
    case "language":
      return pick(LANGUAGES) ?? tag;
    case "education":
      return pick(EDUCATION_LEVELS) ?? tag;
    case "achievement":
      return pick(ACHIEVEMENT_CATEGORIES) ?? tag;
    case "experience":
      return pick(EXPERIENCE_LEVELS) ?? tag;
  }
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
