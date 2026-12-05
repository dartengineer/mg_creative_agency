/**
 * Public website content. Edit text here rather than inside page files.
 *
 * ⚠️  Anything marked CONFIRM or SAMPLE is placeholder content waiting for the
 * agency's real details (brief §20). Replace it before sharing the site widely.
 */

export const agency = {
  name: "MG Creative Agency",
  tagline: "Brand, design, video and motion for ambitious businesses.",
  // CONFIRM: real contact details
  email: "hello@mgcreative.agency",
  phone: "+234 800 000 0000",
  whatsapp: "2348000000000",
  location: "Lagos, Nigeria",
  hours: "Mon – Fri, 9am – 6pm WAT",
  socials: [
    { label: "Instagram", href: "https://instagram.com/" },
    { label: "LinkedIn", href: "https://linkedin.com/" },
    { label: "Behance", href: "https://behance.net/" },
  ],
};

/**
 * Billing settings for quotations, invoices and receipts (brief §7, §20).
 * CONFIRM every value with the agency before sending real invoices.
 */
export const billing = {
  // CONFIRM: registered business name & address printed on quotes/invoices/receipts
  legalName: "MG Creative Agency",
  address: "Lagos, Nigeria",
  rcNumber: "", // CONFIRM: CAC registration number, if any
  depositPercent: 50, // standard 50% upfront / 50% balance — can be changed per quotation
  vatPercent: 0, // CONFIRM: 7.5 if the agency is VAT-registered
  quoteValidDays: 14,
  // CONFIRM: bank account for transfers. Leave accountNumber empty to hide the bank-transfer option.
  bank: { bankName: "", accountName: "MG Creative Agency", accountNumber: "" },
  // CONFIRM: payment, revision and cancellation terms (brief §20)
  defaultTerms: [
    "A 50% deposit is required before work begins; the balance is due before final files are released.",
    "Final, unwatermarked files are released once the balance has been verified.",
    "The quoted price covers the revision rounds stated above. Further changes are quoted separately.",
    "Deposits are non-refundable once work has started.",
  ].join("\n"),
};

export const nav = [
  { href: "/work", label: "Work" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/team", label: "Team" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
];

export const SERVICE_IDS = ["brand-identity", "graphic-design", "video-editing", "motion-graphics", "product-design"] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export type Service = {
  id: ServiceId;
  name: string;
  summary: string;
  description: string;
  deliverables: string[];
  accent: string;
};

export const services: Service[] = [
  {
    id: "brand-identity",
    name: "Brand Identity",
    summary: "Identities that make you recognisable — and remembered.",
    description:
      "We help new and growing businesses define who they are and express it consistently. From strategy and naming direction to logo systems, colour, typography and brand guidelines your whole team can use.",
    deliverables: ["Brand strategy & positioning", "Logo & logo system", "Colour & typography", "Brand guidelines", "Stationery & brand applications"],
    accent: "from-amber-300 to-orange-600",
  },
  {
    id: "graphic-design",
    name: "Graphic Design",
    summary: "Visuals that communicate clearly and convert.",
    description:
      "Campaign visuals, social media content, print and publication design built around your brief and your audience — always on-brand, always on time.",
    deliverables: ["Social media design", "Campaign & advertising visuals", "Print & publications", "Presentations & pitch decks", "Packaging"],
    accent: "from-sky-400 to-blue-700",
  },
  {
    id: "video-editing",
    name: "Video Editing",
    summary: "Stories cut to move people.",
    description:
      "We shape raw footage into brand films, adverts, reels and event videos — with pacing, sound design, colour correction and subtitles handled end-to-end.",
    deliverables: ["Brand & promo films", "Social reels & short-form", "Ads & commercials", "Colour correction & sound", "Subtitles & captions"],
    accent: "from-rose-400 to-fuchsia-700",
  },
  {
    id: "motion-graphics",
    name: "Motion Graphics",
    summary: "Ideas brought to life through movement.",
    description:
      "Animated explainers, logo animations, kinetic typography and motion assets that make your message impossible to scroll past.",
    deliverables: ["Logo animation", "Explainer videos", "Animated social content", "Kinetic typography", "2D / 3D motion"],
    accent: "from-violet-400 to-indigo-800",
  },
  {
    id: "product-design",
    name: "Product Design",
    summary: "Websites and apps people enjoy using.",
    description:
      "User research, flows, wireframes, UI design and clickable prototypes for websites and digital products — designed for real users and ready for development.",
    deliverables: ["UX research & user flows", "Wireframes", "UI design", "Interactive prototypes", "Design systems"],
    accent: "from-emerald-300 to-teal-700",
  },
];

export function getService(id: string | null | undefined) {
  return services.find((s) => s.id === id);
}

export type Project = {
  slug: string;
  title: string;
  client: string;
  year: string;
  services: ServiceId[];
  summary: string;
  brief: string;
  challenge: string;
  approach: string;
  outcome: string;
  /** Optional cover image in /public (e.g. "/work/project.jpg"). Falls back to a gradient. */
  cover?: string;
  accent: string;
  featured?: boolean;
};

// SAMPLE: placeholder projects that show how the portfolio and case studies
// look. Replace with real, client-approved work (and images in /public/work).
export const projects: Project[] = [
  {
    slug: "sample-brand-refresh",
    title: "Brand refresh for a growing fintech",
    client: "Sample project",
    year: "2026",
    services: ["brand-identity", "graphic-design"],
    summary: "A confident new identity system for a payments start-up moving into new markets.",
    brief: "Create an identity that feels trustworthy to customers and bold enough to stand out from established banks.",
    challenge: "The existing logo didn't scale across app icons, cards and print, and every team used the colours differently.",
    approach: "Stakeholder workshops led to a simple brand idea, which shaped a flexible logo system, a focused colour palette and practical guidelines.",
    outcome: "A complete identity and guidelines the client's in-house team now uses across product, marketing and print.",
    accent: "from-amber-300 to-orange-600",
    featured: true,
  },
  {
    slug: "sample-launch-film",
    title: "Product launch film & social cut-downs",
    client: "Sample project",
    year: "2026",
    services: ["video-editing", "motion-graphics"],
    summary: "A 60-second launch film with vertical cut-downs for every social channel.",
    brief: "Turn a day of product footage into a launch film and a set of short social videos.",
    challenge: "Tight turnaround and footage shot without a final script.",
    approach: "We built the story in the edit, added motion graphics to explain key features and graded everything to match the brand palette.",
    outcome: "One hero film and six social edits delivered on schedule for the launch campaign.",
    accent: "from-rose-400 to-fuchsia-700",
    featured: true,
  },
  {
    slug: "sample-booking-app",
    title: "Booking app UX & UI",
    client: "Sample project",
    year: "2025",
    services: ["product-design"],
    summary: "Making appointment booking simple for first-time smartphone users.",
    brief: "Design a booking flow that works for customers who have never booked online before.",
    challenge: "Many users had low confidence with apps and patchy internet connections.",
    approach: "Short interviews, simple user flows and a clickable prototype tested with real customers before final UI design.",
    outcome: "A tested prototype and production-ready UI handed over to the client's developers.",
    accent: "from-emerald-300 to-teal-700",
    featured: true,
  },
  {
    slug: "sample-social-campaign",
    title: "Festive social media campaign",
    client: "Sample project",
    year: "2025",
    services: ["graphic-design"],
    summary: "A month of on-brand festive content across Instagram and X.",
    brief: "Plan and design a seasonal campaign that keeps the brand visible through the holidays.",
    challenge: "High volume of assets with a consistent look across formats.",
    approach: "A flexible campaign template system that let us produce variations quickly without losing quality.",
    outcome: "Over 40 assets delivered across feed, story and banner formats.",
    accent: "from-sky-400 to-blue-700",
  },
  {
    slug: "sample-logo-animation",
    title: "Logo animation & motion kit",
    client: "Sample project",
    year: "2025",
    services: ["motion-graphics", "brand-identity"],
    summary: "Bringing a new logo to life for video intros and social media.",
    brief: "Animate the client's new logo and create reusable motion elements.",
    challenge: "The animation had to work in 2 seconds for social and 6 seconds for video intros.",
    approach: "We explored three motion directions, then refined the chosen one into a kit of intros, outros and transitions.",
    outcome: "A motion kit used across the client's video content.",
    accent: "from-violet-400 to-indigo-800",
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export const values = [
  { title: "Clarity first", body: "Good design solves a problem. We make sure we understand the problem before we open a design tool." },
  { title: "Craft in every detail", body: "From kerning to colour grading, small details are what make work feel premium." },
  { title: "Honest partnership", body: "Clear scope, clear timelines, clear pricing — and regular updates throughout every project." },
  { title: "Growing talent", body: "We invest in emerging creatives through our internship programme and mentorship." },
];

export const processSteps = [
  { title: "Brief", body: "Tell us what you need. We ask the right questions and agree scope, timeline and price in a clear proposal." },
  { title: "Deposit & kick-off", body: "A 50% deposit confirms your slot. We gather references and start research." },
  { title: "Design & review", body: "You review watermarked previews and give feedback within your included revision rounds." },
  { title: "Balance & delivery", body: "Once the balance is confirmed, we release your final, full-quality files." },
];

export const BUDGET_OPTIONS = [
  "Under ₦250,000",
  "₦250,000 – ₦500,000",
  "₦500,000 – ₦1,000,000",
  "₦1,000,000 – ₦3,000,000",
  "Above ₦3,000,000",
  "Not sure yet",
] as const;

export const TIMELINE_OPTIONS = [
  "As soon as possible",
  "Within 2 weeks",
  "Within a month",
  "1 – 3 months",
  "Flexible",
] as const;

export const SOURCE_OPTIONS = ["Instagram", "LinkedIn", "X (Twitter)", "Google search", "Referral / word of mouth", "Other"] as const;
