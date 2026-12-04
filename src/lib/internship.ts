/**
 * Internship programme content & application questions.
 *
 * Everything the public Careers page and the application form display lives
 * here, so the agency can adjust wording, dates and questions in one place.
 *
 * ⚠️  Items marked "CONFIRM" are placeholders — section 20 of the brief says
 * internship duration, stipend, work model, eligibility and deadline still
 * need to be agreed by the agency owners.
 */

export const programme = {
  name: "MG Creative Internship Programme",
  cohort: "2027 Cohort",
  // CONFIRM: application deadline (ISO date, end of day local time)
  deadline: "2027-01-31",
  // CONFIRM: duration
  duration: "3 months",
  // CONFIRM: remote / physical / hybrid
  workArrangement: "Hybrid — remote with in-studio sessions",
  // CONFIRM: minimum weekly commitment
  commitment: "15+ hours per week",
  // CONFIRM: stipend / compensation wording
  compensation: "Shared with shortlisted applicants",
  /** Whether applicants may choose an optional second-preference department. */
  allowSecondPreference: true,
  expectations: [
    "Show up for scheduled check-ins, reviews and team sessions.",
    "Work on real briefs alongside the MG team and meet agreed deadlines.",
    "Receive feedback openly and apply it to the next iteration.",
    "Keep all client work and information confidential.",
    "Communicate early when you are stuck or need more time.",
  ],
  benefits: [
    "Mentorship from working creatives in your department",
    "Real client briefs for your portfolio (where approved)",
    "Weekly critiques and skill-building sessions",
    "Certificate of completion and a recommendation for top performers",
  ],
} as const;

export type QuestionType = "text" | "textarea" | "url" | "select" | "radio" | "checkboxes";

export type Question = {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  placeholder?: string;
  help?: string;
  options?: readonly string[];
};

export const DEPARTMENT_IDS = [
  "graphic-design",
  "brand-identity",
  "video-editing",
  "product-design",
  "motion-graphics",
] as const;

export type DepartmentId = (typeof DEPARTMENT_IDS)[number];

export type Department = {
  id: DepartmentId;
  name: string;
  short: string;
  description: string;
  tools: string[];
  /** Tailwind classes for the department's accent gradient. */
  accent: string;
  questions: Question[];
};

export const departments: Department[] = [
  {
    id: "graphic-design",
    name: "Graphic Design",
    short: "Design",
    description:
      "Create social media graphics, campaign visuals, print and publication layouts that solve real client problems.",
    tools: ["Photoshop", "Illustrator", "InDesign", "Figma", "Canva"],
    accent: "from-sky-400 to-blue-700",
    questions: [
      { id: "strength", label: "What is your major strength as a graphic designer?", type: "textarea", required: true },
      {
        id: "tools",
        label: "Which design software or tools can you use, and how confident are you with each?",
        type: "textarea",
        required: true,
        placeholder: "e.g. Illustrator — confident, Photoshop — intermediate, Figma — beginner",
      },
      {
        id: "enjoy",
        label: "What kinds of design work do you enjoy most?",
        type: "checkboxes",
        required: true,
        options: ["Social media", "Advertising", "Publications", "Digital campaigns", "Packaging", "Other"],
      },
      { id: "brief_approach", label: "When you receive a design brief, how do you understand the problem before designing?", type: "textarea", required: true },
      { id: "balance", label: "How do you balance your creative ideas with a client's brief and target audience?", type: "textarea", required: true },
      { id: "improve", label: "Which graphic design skill do you most want to improve?", type: "textarea", required: true },
      { id: "samples", label: "Link to selected designs or your portfolio", type: "url", required: false, help: "Optional — Behance, Drive, Instagram, etc." },
    ],
  },
  {
    id: "brand-identity",
    name: "Brand Identity Design",
    short: "Branding",
    description:
      "Build visual identities beyond the logo — typography, colour systems, brand strategy and how brands come alive across touchpoints.",
    tools: ["Illustrator", "Figma", "Photoshop", "Pen & paper"],
    accent: "from-amber-300 to-orange-600",
    questions: [
      { id: "meaning", label: "What does brand identity mean to you beyond creating a logo?", type: "textarea", required: true },
      {
        id: "interest",
        label: "Which area interests you most?",
        type: "checkboxes",
        required: true,
        options: ["Logo design", "Typography", "Colour systems", "Brand strategy", "Brand applications"],
      },
      { id: "begin", label: "How would you begin developing a visual identity for a new business?", type: "textarea", required: true },
      { id: "translate", label: "How do you translate a brand's personality, audience and positioning into visual decisions?", type: "textarea", required: true },
      { id: "admire", label: "Which brands have strong identities in your opinion, and what makes them effective?", type: "textarea", required: true },
      { id: "learn", label: "What part of the branding process do you most want to learn?", type: "textarea", required: true },
      { id: "samples", label: "Identity projects, case studies or portfolio link", type: "url", required: false, help: "Optional" },
    ],
  },
  {
    id: "video-editing",
    name: "Video Editing",
    short: "Video",
    description:
      "Cut stories that move people — pacing, sound, colour and subtitles for brand films, reels, ads and campaign content.",
    tools: ["Premiere Pro", "DaVinci Resolve", "Final Cut", "CapCut"],
    accent: "from-rose-400 to-fuchsia-700",
    questions: [
      { id: "strength", label: "What is your major strength or area of interest in video editing?", type: "textarea", required: true },
      { id: "software", label: "Which editing software do you use?", type: "text", required: true, placeholder: "e.g. Premiere Pro, DaVinci Resolve" },
      { id: "kinds", label: "What kinds of videos have you edited or would like to edit?", type: "textarea", required: true },
      { id: "storytelling", label: "How do you use pacing, sound and shot selection to communicate a story or emotion?", type: "textarea", required: true },
      {
        id: "familiar",
        label: "Which areas are you familiar with?",
        type: "checkboxes",
        required: false,
        options: ["Storytelling", "Audio cleanup", "Colour correction", "Subtitles", "Sound design"],
      },
      { id: "develop", label: "What video-editing skill do you most want to develop?", type: "textarea", required: true },
      { id: "samples", label: "Links to videos you have edited", type: "url", required: false, help: "Optional — YouTube, Drive, Vimeo, etc." },
    ],
  },
  {
    id: "product-design",
    name: "Product Design",
    short: "Product",
    description:
      "Design apps and websites people find easy to use — research, user flows, wireframes, UI and interactive prototypes.",
    tools: ["Figma", "FigJam", "Framer", "Maze"],
    accent: "from-emerald-300 to-teal-700",
    questions: [
      { id: "interest", label: "What interests you about designing digital products?", type: "textarea", required: true },
      {
        id: "focus",
        label: "Are you more interested in user experience (UX), user interface (UI), or both?",
        type: "radio",
        required: true,
        options: ["UX", "UI", "Both"],
      },
      { id: "tools", label: "Which tools have you used?", type: "text", required: true, placeholder: "e.g. Figma, FigJam" },
      { id: "approach", label: "How would you approach designing an app or website for a user who is unfamiliar with it?", type: "textarea", required: true },
      { id: "process", label: "What do you understand about user research, user flows, wireframes and prototypes?", type: "textarea", required: true },
      { id: "example", label: "Describe a digital product experience you think works well and why.", type: "textarea", required: true },
      { id: "develop", label: "What product-design skill do you most want to develop?", type: "textarea", required: true },
      { id: "samples", label: "Design or prototype links", type: "url", required: false, help: "Optional" },
    ],
  },
  {
    id: "motion-graphics",
    name: "Motion Video / Motion Graphics",
    short: "Motion",
    description:
      "Bring ideas to life with animation — 2D and 3D motion, kinetic typography and visual effects for brands and campaigns.",
    tools: ["After Effects", "Blender", "Cinema 4D", "Rive"],
    accent: "from-violet-400 to-indigo-800",
    questions: [
      { id: "attracts", label: "What attracts you most to motion design and animation?", type: "textarea", required: true },
      { id: "tools", label: "Which software or tools have you used?", type: "text", required: true, placeholder: "e.g. After Effects, Blender" },
      {
        id: "interest",
        label: "Which areas interest you most?",
        type: "checkboxes",
        required: true,
        options: ["2D animation", "3D animation", "Kinetic typography", "Visual effects"],
      },
      { id: "principles", label: "What animation principles or motion-design concepts are you familiar with?", type: "textarea", required: true },
      { id: "message", label: "How would you make a short animated visual communicate a clear message?", type: "textarea", required: true },
      { id: "learn", label: "What motion-design skill or technique do you most want to learn?", type: "textarea", required: true },
      { id: "samples", label: "Links to animations or motion projects", type: "url", required: false, help: "Optional" },
    ],
  },
];

export const CURRENT_STATUS_OPTIONS = ["Student", "Graduate", "Employed", "Other"] as const;

export const commonQuestions: Question[] = [
  { id: "why_join", label: "Why do you want to join MG Creative Agency's internship programme?", type: "textarea", required: true },
  { id: "strengths", label: "What are your major strengths?", type: "textarea", required: true },
  { id: "learn", label: "What do you look forward to learning during the internship?", type: "textarea", required: true },
  { id: "feedback", label: "How do you respond to constructive feedback?", type: "textarea", required: true },
  {
    id: "weekly_time",
    label: "How much time can you commit each week?",
    type: "select",
    required: true,
    options: ["Less than 10 hours", "10 – 15 hours", "15 – 25 hours", "25 – 40 hours", "Full-time (40+ hours)"],
  },
  {
    id: "equipment",
    label: "Do you have access to a suitable laptop or computer and reliable internet?",
    type: "radio",
    required: true,
    options: ["Yes, both", "Laptop/computer only", "Internet only", "Neither at the moment"],
  },
  {
    id: "links",
    label: "Portfolio, LinkedIn or relevant work links",
    type: "textarea",
    required: false,
    placeholder: "One link per line",
    help: "Optional — no portfolio yet? That's fine. Tell us about your potential in the answers above.",
  },
];

export const APPLICATION_STATUSES = [
  "new",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "accepted",
  "declined",
  "waitlisted",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  new: "New",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview_scheduled: "Interview Scheduled",
  accepted: "Accepted",
  declined: "Declined",
  waitlisted: "Waitlisted",
};

export function getDepartment(id: string | null | undefined): Department | undefined {
  return departments.find((d) => d.id === id);
}

export function formatDeadline(iso: string = programme.deadline) {
  return new Date(`${iso}T23:59:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function isApplicationOpen(now = new Date()) {
  return now <= new Date(`${programme.deadline}T23:59:59`);
}
